package main

import (
	"bufio"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/mail"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	_ "github.com/lib/pq"
	"golang.org/x/crypto/bcrypt"
)

var db *sql.DB
var jwtSecret []byte
var storageRoot string

var viewLimiter sync.Map // ip -> last view timestamp

// loadEnvFile загружает .env только для локального запуска без Docker.
// Значения, уже заданные окружением (например, docker-compose), имеют приоритет.
func loadEnvFile(path string) {
	file, err := os.Open(path)
	if err != nil {
		return
	}
	defer file.Close()

	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		line = strings.TrimPrefix(line, "export ")
		parts := strings.SplitN(line, "=", 2)
		if len(parts) != 2 {
			continue
		}
		key := strings.TrimSpace(parts[0])
		value := strings.Trim(strings.TrimSpace(parts[1]), `"'`)
		if key != "" && os.Getenv(key) == "" {
			_ = os.Setenv(key, value)
		}
	}
}

func randomHex(bytesCount int) string {
	buf := make([]byte, bytesCount)
	if _, err := rand.Read(buf); err != nil {
		return fmt.Sprintf("%d", time.Now().UnixNano())
	}
	return hex.EncodeToString(buf)
}

// requestIP учитывает X-Forwarded-For, когда запрос пришёл через rewrite-прокси Next.js.
func requestIP(c *gin.Context) string {
	if forwarded := c.GetHeader("X-Forwarded-For"); forwarded != "" {
		return strings.TrimSpace(strings.Split(forwarded, ",")[0])
	}
	return c.ClientIP()
}

// errorMessage логирует детали и возвращает безопасное для клиента сообщение.
func errorMessage(err error, fallback string) string {
	if err != nil {
		log.Printf("internal error: %v", err)
	}
	return fallback
}

type Video struct {
	ID          int      `json:"id"`
	UserID      int      `json:"user_id"`
	Username    string   `json:"username"`
	Title       string   `json:"title"`
	Description string   `json:"description"`
	FilePath    string   `json:"file_path"`
	Thumbnail   string   `json:"thumbnail"`
	Duration    int      `json:"duration"`
	Views       int      `json:"views"`
	Likes       int      `json:"likes"`
	Dislikes    int      `json:"dislikes"`
	IsShort     bool     `json:"is_short"`
	Tags        []string `json:"tags"`
}

type UserProfile struct {
	ID          int    `json:"id"`
	Username    string `json:"username"`
	Email       string `json:"email"`
	Avatar      string `json:"avatar"`
	Subscribers int    `json:"subscribers"`
	TotalViews  int    `json:"total_views"`
	TotalVideos int    `json:"total_videos"`
	Description string `json:"description"`
	JoinedDate  string `json:"joined_date"`
}

type RegisterInput struct {
	Username string `json:"username"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type LoginInput struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type Claims struct {
	UserID   int    `json:"user_id"`
	Username string `json:"username"`
	jwt.RegisteredClaims
}

func main() {
	loadEnvFile(".env")

	storageRoot = os.Getenv("STORAGE_ROOT")
	if storageRoot == "" {
		storageRoot = "/app/storage"
	}

	jwtSecret = []byte(os.Getenv("JWT_SECRET"))
	if len(jwtSecret) < 16 {
		log.Fatal("JWT_SECRET must be set and contain at least 16 characters")
	}

	connStr := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
		os.Getenv("DB_HOST"),
		os.Getenv("DB_PORT"),
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"),
		os.Getenv("DB_NAME"),
	)

	var err error
	db, err = sql.Open("postgres", connStr)
	if err != nil {
		log.Fatal("DB open failed:", err)
	}
	defer db.Close()

	err = db.Ping()
	if err != nil {
		log.Fatal("DB ping failed:", err)
	}
	log.Println("Connected to PostgreSQL")

	createTables()

	os.MkdirAll(storageRoot+"/videos", 0755)
	os.MkdirAll(storageRoot+"/thumbnails", 0755)

	r := gin.Default()
	r.MaxMultipartMemory = 500 << 20

	r.Static("/videos", storageRoot+"/videos")
	r.Static("/thumbnails", storageRoot+"/thumbnails")

	config := cors.DefaultConfig()
	origins := os.Getenv("CORS_ORIGINS")
	if origins == "" {
		origins = "http://localhost:3000,http://127.0.0.1:3000"
	}
	config.AllowOrigins = strings.Split(origins, ",")
	config.AllowMethods = []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"}
	config.AllowHeaders = []string{"Origin", "Content-Type", "Authorization"}
	r.Use(cors.New(config))

	// Auth routes
	r.POST("/api/auth/register", register)
	r.POST("/api/auth/login", login)
	r.POST("/api/auth/logout", authMiddleware(), logout)
	r.GET("/api/auth/me", authMiddleware(), getMe)

	// Video routes
	r.GET("/api/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "db": "connected"})
	})

	r.GET("/api/videos", getVideos)
	r.GET("/api/videos/shorts", getShorts)
	r.GET("/api/trending", getTrending)
	r.GET("/api/videos/:id", getVideoByID)
	r.GET("/api/users/liked", authMiddleware(), getLikedVideos)
	r.GET("/api/watch-later", authMiddleware(), getWatchLater)
	r.GET("/api/watch-later/check/:id", authMiddleware(), checkWatchLater)
	r.POST("/api/watch-later", authMiddleware(), addWatchLater)
	r.DELETE("/api/watch-later/:id", authMiddleware(), removeWatchLater)
	r.GET("/api/users/:id", getUserProfile)
	r.GET("/api/users/:id/videos", getUserVideos)
	r.GET("/api/recommendations", getRecommendations)
	r.GET("/api/search", searchVideos)
	r.POST("/api/upload", authMiddleware(), uploadVideo)

	// Like routes
	r.POST("/api/like", authMiddleware(), likeVideo)
	r.GET("/api/videos/:id/likes", authMiddleware(), getVideoLikes)

	// Comment routes
	r.GET("/api/videos/:id/comments", getVideoComments)
	r.POST("/api/comments", authMiddleware(), addComment)
	r.DELETE("/api/comments/:id", authMiddleware(), deleteComment)

	// View route
	r.POST("/api/videos/:id/view", incrementView)

	// Video management routes
	r.DELETE("/api/videos/:id", authMiddleware(), deleteVideo)
	r.PUT("/api/videos/:id", authMiddleware(), updateVideo)

	// Subscribe routes
	r.POST("/api/subscribe", authMiddleware(), toggleSubscribe)
	r.GET("/api/users/:id/subscribers", getSubscribers)
	r.GET("/api/users/:id/check-subscription", authMiddleware(), checkSubscription)
	r.GET("/api/feed", authMiddleware(), getFeed)

	// New route: get user's subscriptions (who they follow)
	r.GET("/api/users/:id/subscriptions", authMiddleware(), getUserSubscriptions)

	log.Println("Server starting on :8080")
	r.Run(":8080")
}

func createTables() {
	_, err := db.Exec(`CREATE TABLE IF NOT EXISTS users (
	id SERIAL PRIMARY KEY, 
	username VARCHAR(100) UNIQUE NOT NULL,
	email VARCHAR(255) UNIQUE NOT NULL, 
	password_hash VARCHAR(255) NOT NULL,
	avatar VARCHAR(255) DEFAULT '/avatars/default.jpg', 
	description TEXT,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`)
	if err != nil {
		log.Printf("Error creating users table: %v", err)
	}

	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS sessions (
	id SERIAL PRIMARY KEY, 
	user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
	token VARCHAR(500) UNIQUE NOT NULL, 
	expires_at TIMESTAMP NOT NULL,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`)
	if err != nil {
		log.Printf("Error creating sessions table: %v", err)
	}

	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS videos (
	id SERIAL PRIMARY KEY, 
	user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
	title VARCHAR(255) NOT NULL, 
	description TEXT, 
	file_path VARCHAR(500) NOT NULL,
	thumbnail_path VARCHAR(500), 
	duration INTEGER DEFAULT 0, 
	views INTEGER DEFAULT 0,
	likes INTEGER DEFAULT 0, 
	dislikes INTEGER DEFAULT 0, 
	is_short BOOLEAN DEFAULT FALSE,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`)
	if err != nil {
		log.Printf("Error creating videos table: %v", err)
	}

	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS tags (
	id SERIAL PRIMARY KEY, 
	name VARCHAR(100) UNIQUE NOT NULL)`)
	if err != nil {
		log.Printf("Error creating tags table: %v", err)
	}

	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS video_tags (
	video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
	tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
	PRIMARY KEY (video_id, tag_id))`)
	if err != nil {
		log.Printf("Error creating video_tags table: %v", err)
	}

	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS comments (
	id SERIAL PRIMARY KEY, 
	user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
	video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
	content TEXT NOT NULL, 
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`)
	if err != nil {
		log.Printf("Error creating comments table: %v", err)
	}

	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS video_likes (
	user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
	video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
	like_type INTEGER NOT NULL, 
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (user_id, video_id))`)
	if err != nil {
		log.Printf("Error creating video_likes table: %v", err)
	}

	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS subscriptions (
	subscriber_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
	subscribed_to INTEGER REFERENCES users(id) ON DELETE CASCADE,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (subscriber_id, subscribed_to))`)
	if err != nil {
		log.Printf("Error creating subscriptions table: %v", err)
	}

	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS watch_later (
	user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
	video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (user_id, video_id))`)
	if err != nil {
		log.Printf("Error creating watch_later table: %v", err)
	}

	log.Println("Database tables created/verified")
}

func register(c *gin.Context) {
	var input RegisterInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверные данные"})
		return
	}
	if len(input.Username) < 3 || len(input.Username) > 50 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Имя пользователя должно быть от 3 до 50 символов"})
		return
	}
	if len(input.Password) < 6 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Пароль должен быть не менее 6 символов"})
		return
	}
	if _, err := mail.ParseAddress(input.Email); err != nil || len(input.Email) > 255 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный email"})
		return
	}

	var exists int
	err := db.QueryRow("SELECT COUNT(*) FROM users WHERE email = $1 OR username = $2", input.Email, input.Username).Scan(&exists)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	if exists > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "Пользователь уже существует"})
		return
	}
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка регистрации"})
		return
	}
	var userID int
	err = db.QueryRow(`INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id`, input.Username, input.Email, string(hashedPassword)).Scan(&userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка регистрации")})
		return
	}
	token, expiresAt, err := generateToken(userID, input.Username)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка создания сессии"})
		return
	}
	if _, err := db.Exec(`INSERT INTO sessions (user_id, token, expires_at) VALUES ($1, $2, $3)`, userID, token, expiresAt); err != nil {
		log.Printf("session insert error: %v", err)
	}
	c.JSON(http.StatusOK, gin.H{"id": userID, "username": input.Username, "token": token, "message": "Регистрация успешна"})
}

func login(c *gin.Context) {
	var input LoginInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверные данные"})
		return
	}
	var userID int
	var username string
	var passwordHash string
	err := db.QueryRow("SELECT id, username, password_hash FROM users WHERE email = $1", input.Email).Scan(&userID, &username, &passwordHash)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Неверный email или пароль"})
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(input.Password)) != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Неверный email или пароль"})
		return
	}
	token, expiresAt, err := generateToken(userID, username)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка создания сессии"})
		return
	}
	if _, err := db.Exec(`INSERT INTO sessions (user_id, token, expires_at) VALUES ($1, $2, $3)`, userID, token, expiresAt); err != nil {
		log.Printf("session insert error: %v", err)
	}
	c.JSON(http.StatusOK, gin.H{"id": userID, "username": username, "token": token, "message": "Вход успешен"})
}

func logout(c *gin.Context) {
	token := strings.TrimPrefix(c.GetHeader("Authorization"), "Bearer ")
	if _, err := db.Exec(`DELETE FROM sessions WHERE token = $1`, token); err != nil {
		log.Printf("session delete error: %v", err)
	}
	c.JSON(http.StatusOK, gin.H{"message": "Выход успешен"})
}

func getMe(c *gin.Context) {
	userID := c.GetInt("user_id")
	var user UserProfile
	err := db.QueryRow(`SELECT u.id, u.username, u.email, u.avatar,
		(SELECT COUNT(*) FROM subscriptions WHERE subscribed_to = u.id),
		(SELECT COALESCE(SUM(v.views), 0) FROM videos v WHERE v.user_id = u.id),
		(SELECT COUNT(*) FROM videos WHERE user_id = u.id), 
		COALESCE(u.description, '') as description, 
		u.created_at
		FROM users u WHERE u.id = $1`, userID).Scan(
		&user.ID, &user.Username, &user.Email, &user.Avatar,
		&user.Subscribers, &user.TotalViews, &user.TotalVideos,
		&user.Description, &user.JoinedDate)
	if err != nil {
		log.Printf("getMe error: %v", err)
		c.JSON(http.StatusNotFound, gin.H{"error": "Пользователь не найден"})
		return
	}
	c.JSON(http.StatusOK, user)
}

func authMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Требуется авторизация"})
			c.Abort()
			return
		}
		tokenString := strings.TrimPrefix(authHeader, "Bearer ")
		token, err := jwt.ParseWithClaims(tokenString, &Claims{}, func(token *jwt.Token) (interface{}, error) {
			return jwtSecret, nil
		}, jwt.WithValidMethods([]string{"HS256"}))
		if err != nil || !token.Valid {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Неверный токен"})
			c.Abort()
			return
		}
		claims, ok := token.Claims.(*Claims)
		if !ok {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Неверный формат токена"})
			c.Abort()
			return
		}
		var active int
		if err := db.QueryRow(`SELECT COUNT(*) FROM sessions WHERE token = $1 AND expires_at > NOW()`, tokenString).Scan(&active); err != nil || active == 0 {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Сессия не активна"})
			c.Abort()
			return
		}
		c.Set("user_id", claims.UserID)
		c.Set("username", claims.Username)
		c.Next()
	}
}

func generateToken(userID int, username string) (string, time.Time, error) {
	expiresAt := time.Now().Add(24 * time.Hour * 7)
	claims := Claims{UserID: userID, Username: username, RegisteredClaims: jwt.RegisteredClaims{
		ExpiresAt: jwt.NewNumericDate(expiresAt), IssuedAt: jwt.NewNumericDate(time.Now())}}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signed, err := token.SignedString(jwtSecret)
	return signed, expiresAt, err
}

// storagePath превращает публичный путь вида /videos/xxx.mp4 в путь внутри контейнера.
func storagePath(publicPath string) (string, error) {
	if !strings.HasPrefix(publicPath, "/videos/") && !strings.HasPrefix(publicPath, "/thumbnails/") {
		return "", fmt.Errorf("unexpected storage path")
	}
	name := filepath.Base(publicPath)
	if name == "." || name == ".." || strings.Contains(name, string(filepath.Separator)) {
		return "", fmt.Errorf("unsafe storage path")
	}
	return filepath.Join(storageRoot, strings.TrimPrefix(publicPath, "/")), nil
}

// getVideoDuration возвращает реальную длительность видео в секундах
func getVideoDuration(filePath string) (int, error) {
	log.Printf("getVideoDuration: checking file: %s", filePath)

	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		log.Printf("File does not exist: %s", filePath)
		return 60, err
	}

	cmd := exec.Command("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath)
	output, err := cmd.Output()
	if err != nil {
		log.Printf("ffprobe error: %v", err)
		return 60, err
	}
	durationStr := strings.TrimSpace(string(output))
	log.Printf("ffprobe duration raw: '%s'", durationStr)
	if durationStr == "" {
		log.Printf("ffprobe returned empty duration, using default 60")
		return 60, nil
	}
	durationFloat, err := strconv.ParseFloat(durationStr, 64)
	if err != nil {
		log.Printf("ffprobe parse error: %v, using default 60", err)
		return 60, err
	}
	return int(durationFloat), nil
}

func uploadVideo(c *gin.Context) {
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 500<<20)

	file, header, err := c.Request.FormFile("video")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Файл не найден"})
		return
	}
	defer file.Close()

	userID := c.GetInt("user_id")
	title := c.PostForm("title")
	description := c.PostForm("description")
	tagsStr := c.PostForm("tags")
	isShortStr := c.PostForm("is_short")
	isShort := isShortStr == "true"

	if strings.TrimSpace(title) == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Название обязательно"})
		return
	}
	if len(title) > 200 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Название слишком длинное"})
		return
	}

	fileExt := strings.ToLower(filepath.Ext(header.Filename))
	allowedExt := map[string]bool{".mp4": true, ".webm": true, ".mov": true, ".mkv": true}
	if !allowedExt[fileExt] {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Поддерживаются только MP4, WebM, MOV и MKV"})
		return
	}

	// Имя файла не зависит от пользовательского ввода: исключаем path traversal.
	fileName := fmt.Sprintf("video_%d_%s%s", userID, randomHex(12), fileExt)
	filePath := filepath.Join(storageRoot+"/videos", fileName)

	dst, err := os.Create(filePath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка сохранения файла"})
		return
	}
	defer dst.Close()

	if _, err = io.Copy(dst, file); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка записи файла"})
		return
	}

	// Генерируем обложку через ffmpeg
	thumbnailName := fmt.Sprintf("thumb_%d_%s.jpg", userID, randomHex(12))
	thumbnailFilePath := filepath.Join(storageRoot+"/thumbnails", thumbnailName)

	var scale string
	if isShort {
		scale = "360:640"
	} else {
		scale = "640:360"
	}

	cmd := exec.Command("ffmpeg", "-i", filePath, "-ss", "00:00:02", "-vframes", "1", "-vf", "scale="+scale, "-y", thumbnailFilePath)
	if err := cmd.Run(); err != nil {
		log.Printf("Warning: ffmpeg thumbnail generation failed: %v", err)
	}
	thumbnailPath := "/thumbnails/" + thumbnailName

	duration, err := getVideoDuration(filePath)
	if err != nil {
		log.Printf("Warning: failed to get video duration: %v, using default 60", err)
		duration = 60
	}
	if isShort && duration > 60 {
		duration = 60
	}
	var videoID int
	err = db.QueryRow(`INSERT INTO videos (user_id, title, description, file_path, thumbnail_path, duration, views, likes, dislikes, is_short)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
		userID, title, description, "/videos/"+fileName, thumbnailPath, duration, 0, 0, 0, isShort).Scan(&videoID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка сохранения видео")})
		return
	}

	if tagsStr != "" {
		tags := strings.Split(tagsStr, ",")
		for _, tagName := range tags {
			tagName = strings.TrimSpace(tagName)
			if tagName == "" {
				continue
			}
			var tagID int
			err = db.QueryRow(`SELECT id FROM tags WHERE name = $1`, tagName).Scan(&tagID)
			if err != nil {
				err = db.QueryRow(`INSERT INTO tags (name) VALUES ($1) RETURNING id`, tagName).Scan(&tagID)
				if err != nil {
					log.Printf("Ошибка создания тега: %v", err)
					continue
				}
			}
			_, err = db.Exec(`INSERT INTO video_tags (video_id, tag_id) VALUES ($1, $2)`, videoID, tagID)
			if err != nil {
				log.Printf("Ошибка связи тега: %v", err)
			}
		}
	}

	c.JSON(http.StatusOK, gin.H{"id": videoID, "message": "Видео загружено"})
}

func getVideos(c *gin.Context) {
	videos, err := fetchVideos("FALSE")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, videos)
}

func getShorts(c *gin.Context) {
	videos, err := fetchVideos("TRUE")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, videos)
}

func fetchVideos(isShort string) ([]Video, error) {
	return queryVideos(`SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id WHERE v.is_short = $1 ORDER BY v.created_at DESC`, isShort)
}

func getTrending(c *gin.Context) {
	videos, err := queryVideos(`SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id
		WHERE v.created_at > NOW() - INTERVAL '7 days'
		ORDER BY v.views DESC, v.likes DESC LIMIT 20`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, videos)
}

func getLikedVideos(c *gin.Context) {
	userID := c.GetInt("user_id")
	videos, err := queryVideos(`SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id
		JOIN video_likes vl ON vl.video_id = v.id AND vl.user_id = $1 AND vl.like_type = 1
		ORDER BY vl.created_at DESC`, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, videos)
}

func getWatchLater(c *gin.Context) {
	userID := c.GetInt("user_id")
	videos, err := queryVideos(`SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id
		JOIN watch_later wl ON wl.video_id = v.id AND wl.user_id = $1
		ORDER BY wl.created_at DESC`, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, videos)
}

func checkWatchLater(c *gin.Context) {
	userID := c.GetInt("user_id")
	var saved int
	if err := db.QueryRow(`SELECT COUNT(*) FROM watch_later WHERE user_id = $1 AND video_id = $2`, userID, c.Param("id")).Scan(&saved); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, gin.H{"saved": saved > 0})
}

func addWatchLater(c *gin.Context) {
	userID := c.GetInt("user_id")
	var input struct {
		VideoID int `json:"video_id"`
	}
	if err := c.ShouldBindJSON(&input); err != nil || input.VideoID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверный video_id"})
		return
	}
	var exists int
	if err := db.QueryRow("SELECT COUNT(*) FROM videos WHERE id = $1", input.VideoID).Scan(&exists); err != nil || exists == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Видео не найдено"})
		return
	}
	if _, err := db.Exec(`INSERT INTO watch_later (user_id, video_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, userID, input.VideoID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, gin.H{"saved": true})
}

func removeWatchLater(c *gin.Context) {
	userID := c.GetInt("user_id")
	if _, err := db.Exec(`DELETE FROM watch_later WHERE user_id = $1 AND video_id = $2`, userID, c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, gin.H{"saved": false})
}

func getVideoByID(c *gin.Context) {
	id := c.Param("id")
	var v Video
	err := db.QueryRow(`SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id WHERE v.id = $1`, id).Scan(&v.ID, &v.UserID, &v.Username, &v.Title, &v.Description, &v.FilePath, &v.Thumbnail, &v.Duration, &v.Views, &v.Likes, &v.Dislikes, &v.IsShort)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Video not found"})
		return
	}
	v.Tags, _ = fetchTags(v.ID)
	c.JSON(http.StatusOK, v)
}

func fetchTags(videoID int) ([]string, error) {
	rows, err := db.Query(`SELECT t.name FROM tags t JOIN video_tags vt ON t.id = vt.tag_id WHERE vt.video_id = $1`, videoID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var tags []string
	for rows.Next() {
		var tag string
		rows.Scan(&tag)
		tags = append(tags, tag)
	}
	return tags, rows.Err()
}

func scanVideoRows(rows *sql.Rows) ([]Video, error) {
	defer rows.Close()
	videos := []Video{}
	for rows.Next() {
		var v Video
		if err := rows.Scan(&v.ID, &v.UserID, &v.Username, &v.Title, &v.Description, &v.FilePath,
			&v.Thumbnail, &v.Duration, &v.Views, &v.Likes, &v.Dislikes, &v.IsShort); err != nil {
			return nil, err
		}
		v.Tags, _ = fetchTags(v.ID)
		videos = append(videos, v)
	}
	return videos, rows.Err()
}

func queryVideos(query string, args ...interface{}) ([]Video, error) {
	rows, err := db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	return scanVideoRows(rows)
}

func getUserProfile(c *gin.Context) {
	userID := c.Param("id")
	log.Printf("getUserProfile: userID=%s", userID)

	var profile UserProfile

	err := db.QueryRow(`SELECT id, username, COALESCE(avatar, '/avatars/default.jpg'),
		COALESCE(description, ''), created_at
		FROM users WHERE id = $1`, userID).Scan(
		&profile.ID, &profile.Username, &profile.Avatar,
		&profile.Description, &profile.JoinedDate)

	if err != nil {
		log.Printf("DB error: %v", err)
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	db.QueryRow(`SELECT COUNT(*) FROM subscriptions WHERE subscribed_to = $1`, userID).Scan(&profile.Subscribers)
	db.QueryRow(`SELECT COALESCE(SUM(views), 0) FROM videos WHERE user_id = $1`, userID).Scan(&profile.TotalViews)
	db.QueryRow(`SELECT COUNT(*) FROM videos WHERE user_id = $1`, userID).Scan(&profile.TotalVideos)

	log.Printf("Profile: id=%d, username=%s, videos=%d, views=%d, subs=%d",
		profile.ID, profile.Username, profile.TotalVideos, profile.TotalViews, profile.Subscribers)

	// Публичный профиль не должен раскрывать email.
	c.JSON(http.StatusOK, gin.H{
		"id": profile.ID, "username": profile.Username, "avatar": profile.Avatar,
		"subscribers": profile.Subscribers, "total_views": profile.TotalViews,
		"total_videos": profile.TotalVideos, "description": profile.Description,
		"joined_date": profile.JoinedDate,
	})
}

func getUserVideos(c *gin.Context) {
	userID := c.Param("id")
	videos, err := queryVideos(`SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id WHERE v.user_id = $1 ORDER BY v.created_at DESC`, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, videos)
}

func getRecommendations(c *gin.Context) {
	tags := c.Query("tags")
	if tags == "" {
		videos, _ := fetchVideos("FALSE")
		if len(videos) > 10 {
			videos = videos[:10]
		}
		c.JSON(http.StatusOK, videos)
		return
	}

	query := `
		SELECT DISTINCT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
			v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v
		JOIN users u ON v.user_id = u.id
		JOIN video_tags vt ON v.id = vt.video_id
		JOIN tags t ON vt.tag_id = t.id
		WHERE t.name = ANY(string_to_array($1, ','))
			AND v.is_short = false
		ORDER BY v.likes DESC
		LIMIT 10
	`

	videos, err := queryVideos(query, tags)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, videos)
}

func searchVideos(c *gin.Context) {
	q := c.Query("q")
	if q == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Query required"})
		return
	}
	videos, err := queryVideos(`SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id
		WHERE v.title ILIKE $1 OR v.description ILIKE $1
		   OR EXISTS (SELECT 1 FROM video_tags vt JOIN tags t ON t.id = vt.tag_id
		              WHERE vt.video_id = v.id AND t.name ILIKE $1)
		ORDER BY v.views DESC LIMIT 20`, "%"+q+"%")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, videos)
}

func likeVideo(c *gin.Context) {
	userID := c.GetInt("user_id")

	var input struct {
		VideoID  int `json:"video_id"`
		LikeType int `json:"like_type"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		log.Printf("Bind error: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверные данные"})
		return
	}

	log.Printf("Like request: user_id=%d, video_id=%d, like_type=%d", userID, input.VideoID, input.LikeType)

	if input.VideoID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверный video_id"})
		return
	}

	var exists int
	err := db.QueryRow("SELECT COUNT(*) FROM videos WHERE id = $1", input.VideoID).Scan(&exists)
	if err != nil {
		log.Printf("DB error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка базы данных"})
		return
	}
	if exists == 0 {
		log.Printf("Video %d not found", input.VideoID)
		c.JSON(http.StatusNotFound, gin.H{"error": "Видео не найдено"})
		return
	}

	var existingLike int
	err = db.QueryRow("SELECT like_type FROM video_likes WHERE user_id = $1 AND video_id = $2", userID, input.VideoID).Scan(&existingLike)

	if err == sql.ErrNoRows {
		if input.LikeType != 0 {
			db.Exec("INSERT INTO video_likes (user_id, video_id, like_type) VALUES ($1, $2, $3)", userID, input.VideoID, input.LikeType)
		}
	} else if err == nil {
		if input.LikeType == 0 {
			db.Exec("DELETE FROM video_likes WHERE user_id = $1 AND video_id = $2", userID, input.VideoID)
		} else {
			db.Exec("UPDATE video_likes SET like_type = $1 WHERE user_id = $2 AND video_id = $3", input.LikeType, userID, input.VideoID)
		}
	}

	updateVideoLikes(input.VideoID)

	var likes, dislikes int
	db.QueryRow("SELECT COALESCE(SUM(CASE WHEN like_type = 1 THEN 1 ELSE 0 END), 0), COALESCE(SUM(CASE WHEN like_type = -1 THEN 1 ELSE 0 END), 0) FROM video_likes WHERE video_id = $1", input.VideoID).Scan(&likes, &dislikes)

	c.JSON(http.StatusOK, gin.H{"likes": likes, "dislikes": dislikes, "user_like": input.LikeType})
}

func getVideoLikes(c *gin.Context) {
	videoID := c.Param("id")
	userID := c.GetInt("user_id")
	var likes, dislikes, userLike int
	db.QueryRow("SELECT COALESCE(SUM(CASE WHEN like_type = 1 THEN 1 ELSE 0 END), 0), COALESCE(SUM(CASE WHEN like_type = -1 THEN 1 ELSE 0 END), 0) FROM video_likes WHERE video_id = $1", videoID).Scan(&likes, &dislikes)
	db.QueryRow("SELECT COALESCE(like_type, 0) FROM video_likes WHERE user_id = $1 AND video_id = $2", userID, videoID).Scan(&userLike)
	c.JSON(http.StatusOK, gin.H{"likes": likes, "dislikes": dislikes, "user_like": userLike})
}

func updateVideoLikes(videoID int) {
	var likes, dislikes int
	db.QueryRow("SELECT COALESCE(SUM(CASE WHEN like_type = 1 THEN 1 ELSE 0 END), 0), COALESCE(SUM(CASE WHEN like_type = -1 THEN 1 ELSE 0 END), 0) FROM video_likes WHERE video_id = $1", videoID).Scan(&likes, &dislikes)
	db.Exec("UPDATE videos SET likes = $1, dislikes = $2 WHERE id = $3", likes, dislikes, videoID)
}

func getVideoComments(c *gin.Context) {
	videoID := c.Param("id")
	rows, err := db.Query(`SELECT c.id, c.user_id, u.username, c.content, c.created_at
		FROM comments c JOIN users u ON c.user_id = u.id WHERE c.video_id = $1 ORDER BY c.created_at DESC`, videoID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	defer rows.Close()
	type Comment struct {
		ID, UserID                   int
		Username, Content, CreatedAt string
	}
	var comments []Comment
	for rows.Next() {
		var comment Comment
		rows.Scan(&comment.ID, &comment.UserID, &comment.Username, &comment.Content, &comment.CreatedAt)
		comments = append(comments, comment)
	}
	c.JSON(http.StatusOK, comments)
}

func addComment(c *gin.Context) {
	userID := c.GetInt("user_id")
	username := c.GetString("username")
	var input struct {
		VideoID int    `json:"video_id"`
		Content string `json:"content"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверные данные"})
		return
	}
	if strings.TrimSpace(input.Content) == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Комментарий не может быть пустым"})
		return
	}
	var commentID int
	err := db.QueryRow(`INSERT INTO comments (user_id, video_id, content) VALUES ($1, $2, $3) RETURNING id`, userID, input.VideoID, input.Content).Scan(&commentID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка добавления комментария"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"id":         commentID,
		"user_id":    userID,
		"username":   username,
		"content":    input.Content,
		"created_at": time.Now().Format("2006-01-02T15:04:05Z"),
		"message":    "Комментарий добавлен",
	})
}

func deleteComment(c *gin.Context) {
	userID := c.GetInt("user_id")
	commentID := c.Param("id")
	var exists int
	db.QueryRow("SELECT COUNT(*) FROM comments WHERE id = $1 AND user_id = $2", commentID, userID).Scan(&exists)
	if exists == 0 {
		c.JSON(http.StatusForbidden, gin.H{"error": "Нельзя удалить чужой комментарий"})
		return
	}
	db.Exec("DELETE FROM comments WHERE id = $1 AND user_id = $2", commentID, userID)
	c.JSON(http.StatusOK, gin.H{"message": "Комментарий удалён"})
}

func incrementView(c *gin.Context) {
	videoID := c.Param("id")

	// Защита от накрутки: не чаще одного просмотра с IP в минуту.
	key := requestIP(c) + ":" + videoID
	now := time.Now()
	if last, ok := viewLimiter.Load(key); ok {
		if now.Sub(last.(time.Time)) < time.Minute {
			var views int
			db.QueryRow("SELECT views FROM videos WHERE id = $1", videoID).Scan(&views)
			c.JSON(http.StatusOK, gin.H{"views": views})
			return
		}
	}
	viewLimiter.Store(key, now)

	db.Exec("UPDATE videos SET views = views + 1 WHERE id = $1", videoID)
	var views int
	db.QueryRow("SELECT views FROM videos WHERE id = $1", videoID).Scan(&views)
	c.JSON(http.StatusOK, gin.H{"views": views})
}

func deleteVideo(c *gin.Context) {
	userID := c.GetInt("user_id")
	videoID := c.Param("id")
	var exists int
	db.QueryRow("SELECT COUNT(*) FROM videos WHERE id = $1 AND user_id = $2", videoID, userID).Scan(&exists)
	if exists == 0 {
		c.JSON(http.StatusForbidden, gin.H{"error": "Нельзя удалить чужое видео"})
		return
	}
	var filePath, thumbnailPath string
	db.QueryRow("SELECT file_path, COALESCE(thumbnail_path, '') FROM videos WHERE id = $1", videoID).Scan(&filePath, &thumbnailPath)
	db.Exec("DELETE FROM video_tags WHERE video_id = $1", videoID)
	db.Exec("DELETE FROM video_likes WHERE video_id = $1", videoID)
	db.Exec("DELETE FROM comments WHERE video_id = $1", videoID)
	db.Exec("DELETE FROM watch_later WHERE video_id = $1", videoID)
	db.Exec("DELETE FROM videos WHERE id = $1 AND user_id = $2", videoID, userID)
	for _, publicPath := range []string{filePath, thumbnailPath} {
		if publicPath == "" {
			continue
		}
		if fullPath, err := storagePath(publicPath); err == nil {
			if err := os.Remove(fullPath); err != nil {
				log.Printf("failed to remove %s: %v", fullPath, err)
			}
		}
	}
	c.JSON(http.StatusOK, gin.H{"message": "Видео удалено"})
}

func updateVideo(c *gin.Context) {
	userID := c.GetInt("user_id")
	videoID := c.Param("id")
	var exists int
	db.QueryRow("SELECT COUNT(*) FROM videos WHERE id = $1 AND user_id = $2", videoID, userID).Scan(&exists)
	if exists == 0 {
		c.JSON(http.StatusForbidden, gin.H{"error": "Нельзя редактировать чужое видео"})
		return
	}
	var input struct{ Title, Description string }
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверные данные"})
		return
	}
	if input.Title == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Название обязательно"})
		return
	}
	db.Exec(`UPDATE videos SET title = $1, description = $2 WHERE id = $3 AND user_id = $4`, input.Title, input.Description, videoID, userID)
	c.JSON(http.StatusOK, gin.H{"message": "Видео обновлено"})
}

func toggleSubscribe(c *gin.Context) {
	userID := c.GetInt("user_id")

	var input struct {
		AuthorID int `json:"author_id"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверные данные"})
		return
	}

	if userID == input.AuthorID {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Нельзя подписаться на себя"})
		return
	}

	var exists int
	err := db.QueryRow("SELECT COUNT(*) FROM users WHERE id = $1", input.AuthorID).Scan(&exists)
	if err != nil || exists == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Пользователь не найден"})
		return
	}

	var subscribed bool
	err = db.QueryRow("SELECT COUNT(*) > 0 FROM subscriptions WHERE subscriber_id = $1 AND subscribed_to = $2", userID, input.AuthorID).Scan(&subscribed)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка базы данных"})
		return
	}

	if subscribed {
		_, err = db.Exec("DELETE FROM subscriptions WHERE subscriber_id = $1 AND subscribed_to = $2", userID, input.AuthorID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка отписки"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"subscribed": false, "message": "Вы отписались"})
	} else {
		_, err = db.Exec("INSERT INTO subscriptions (subscriber_id, subscribed_to) VALUES ($1, $2)", userID, input.AuthorID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка подписки"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"subscribed": true, "message": "Вы подписались"})
	}
}

func getSubscribers(c *gin.Context) {
	userID := c.Param("id")
	rows, err := db.Query(`SELECT u.id, u.username, u.avatar FROM users u
		JOIN subscriptions s ON u.id = s.subscriber_id WHERE s.subscribed_to = $1 ORDER BY s.created_at DESC`, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	defer rows.Close()
	type Subscriber struct {
		ID               int
		Username, Avatar string
	}
	var subscribers []Subscriber
	for rows.Next() {
		var sub Subscriber
		rows.Scan(&sub.ID, &sub.Username, &sub.Avatar)
		subscribers = append(subscribers, sub)
	}
	c.JSON(http.StatusOK, subscribers)
}

func checkSubscription(c *gin.Context) {
	userID := c.GetInt("user_id")
	authorID := c.Param("id")

	log.Printf("checkSubscription: userID=%d, authorID=%s", userID, authorID)

	var subscribed bool
	err := db.QueryRow("SELECT COUNT(*) > 0 FROM subscriptions WHERE subscriber_id = $1 AND subscribed_to = $2", userID, authorID).Scan(&subscribed)
	if err != nil {
		log.Printf("checkSubscription error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}

	log.Printf("checkSubscription result: subscribed=%v", subscribed)
	c.JSON(http.StatusOK, gin.H{"subscribed": subscribed})
}

func getFeed(c *gin.Context) {
	userID := c.GetInt("user_id")
	videos, err := queryVideos(`SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short FROM videos v
		JOIN users u ON v.user_id = u.id JOIN subscriptions s ON v.user_id = s.subscribed_to
		WHERE s.subscriber_id = $1 ORDER BY v.created_at DESC LIMIT 20`, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	c.JSON(http.StatusOK, videos)
}

// getUserSubscriptions возвращает список каналов, на которые подписан пользователь
func getUserSubscriptions(c *gin.Context) {
	userID := c.Param("id")

	rows, err := db.Query(`
		SELECT u.id, u.username, COALESCE(u.avatar, '/avatars/default.jpg') as avatar
		FROM users u
		JOIN subscriptions s ON u.id = s.subscribed_to
		WHERE s.subscriber_id = $1
		ORDER BY s.created_at DESC
	`, userID)

	if err != nil {
		log.Printf("getUserSubscriptions error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": errorMessage(err, "Ошибка базы данных")})
		return
	}
	defer rows.Close()

	type Subscription struct {
		ID       int    `json:"id"`
		Username string `json:"username"`
		Avatar   string `json:"avatar"`
	}

	var subscriptions []Subscription
	for rows.Next() {
		var sub Subscription
		err := rows.Scan(&sub.ID, &sub.Username, &sub.Avatar)
		if err != nil {
			log.Printf("getUserSubscriptions scan error: %v", err)
			continue
		}
		subscriptions = append(subscriptions, sub)
	}

	c.JSON(http.StatusOK, subscriptions)
}
