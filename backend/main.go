package main

import (
	"database/sql"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	_ "github.com/lib/pq"
)

var db *sql.DB
var jwtSecret = []byte("smotrub-secret-key-change-in-production")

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
	ID           int    `json:"id"`
	Username     string `json:"username"`
	Email        string `json:"email"`
	Avatar       string `json:"avatar"`
	Subscribers  int    `json:"subscribers"`
	TotalViews   int    `json:"total_views"`
	TotalVideos  int    `json:"total_videos"`
	Description  string `json:"description"`
	JoinedDate   string `json:"joined_date"`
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

	os.MkdirAll("/app/storage/videos", 0755)
	os.MkdirAll("/app/storage/thumbnails", 0755)

	r := gin.Default()
	r.MaxMultipartMemory = 500 << 20

	r.Static("/videos", "/app/storage/videos")

	config := cors.DefaultConfig()
	config.AllowOrigins = []string{"http://localhost:3000", "http://127.0.0.1:3000"}
	config.AllowMethods = []string{"GET", "POST", "PUT", "DELETE"}
	config.AllowHeaders = []string{"Origin", "Content-Type", "Authorization"}
	r.Use(cors.New(config))

	// Auth routes
	r.POST("/api/auth/register", register)
	r.POST("/api/auth/login", login)
	r.POST("/api/auth/logout", logout)
	r.GET("/api/auth/me", authMiddleware(), getMe)
	r.POST("/api/auth/recover", recoverPassword)

	// Video routes
	r.GET("/api/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "db": "connected"})
	})

	r.GET("/api/videos", getVideos)
	r.GET("/api/videos/shorts", getShorts)
	r.GET("/api/videos/:id", getVideoByID)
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

	// Subscribe routes
	r.POST("/api/subscribe", authMiddleware(), toggleSubscribe)
	r.GET("/api/users/:id/subscribers", getSubscribers)
	r.GET("/api/users/:id/check-subscription", authMiddleware(), checkSubscription)
	r.GET("/api/feed", authMiddleware(), getFeed)

	log.Println("Server starting on :8080")
	r.Run(":8080")
}

func createTables() {
	_, err := db.Exec(`
	CREATE TABLE IF NOT EXISTS users (
	id SERIAL PRIMARY KEY,
	username VARCHAR(100) UNIQUE NOT NULL,
	email VARCHAR(255) UNIQUE NOT NULL,
	password_hash VARCHAR(255) NOT NULL,
	avatar VARCHAR(255) DEFAULT '/avatars/default.jpg',
	description TEXT,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	)`)
	if err != nil {
		log.Printf("Error creating users table: %v", err)
	}

	_, err = db.Exec(`
	CREATE TABLE IF NOT EXISTS sessions (
	id SERIAL PRIMARY KEY,
	user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
	token VARCHAR(500) UNIQUE NOT NULL,
	expires_at TIMESTAMP NOT NULL,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	)`)
	if err != nil {
		log.Printf("Error creating sessions table: %v", err)
	}

	_, err = db.Exec(`
	CREATE TABLE IF NOT EXISTS videos (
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
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	)`)
	if err != nil {
		log.Printf("Error creating videos table: %v", err)
	}

	_, err = db.Exec(`
	CREATE TABLE IF NOT EXISTS tags (
	id SERIAL PRIMARY KEY,
	name VARCHAR(100) UNIQUE NOT NULL
	)`)
	if err != nil {
		log.Printf("Error creating tags table: %v", err)
	}

	_, err = db.Exec(`
	CREATE TABLE IF NOT EXISTS video_tags (
	video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
	tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
	PRIMARY KEY (video_id, tag_id)
	)`)
	if err != nil {
		log.Printf("Error creating video_tags table: %v", err)
	}

	_, err = db.Exec(`
	CREATE TABLE IF NOT EXISTS comments (
	id SERIAL PRIMARY KEY,
	user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
	video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
	content TEXT NOT NULL,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	)`)
	if err != nil {
		log.Printf("Error creating comments table: %v", err)
	}

	_, err = db.Exec(`
	CREATE TABLE IF NOT EXISTS video_likes (
	user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
	video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
	like_type INTEGER NOT NULL,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (user_id, video_id)
	)`)
	if err != nil {
		log.Printf("Error creating video_likes table: %v", err)
	}

	_, err = db.Exec(`
	CREATE TABLE IF NOT EXISTS subscriptions (
	subscriber_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
	subscribed_to INTEGER REFERENCES users(id) ON DELETE CASCADE,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (subscriber_id, subscribed_to)
	)`)
	if err != nil {
		log.Printf("Error creating subscriptions table: %v", err)
	}

	log.Println("Database tables created/verified")
}

func register(c *gin.Context) {
	var input RegisterInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверные данные"})
		return
	}

	var exists int
	err := db.QueryRow("SELECT COUNT(*) FROM users WHERE email = $1 OR username = $2", input.Email, input.Username).Scan(&exists)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка базы данных"})
		return
	}
	if exists > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "Пользователь с таким email или именем уже существует"})
		return
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка хэширования пароля"})
		return
	}

	var userID int
	err = db.QueryRow(`INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id`, input.Username, input.Email, string(hashedPassword)).Scan(&userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка создания пользователя: " + err.Error()})
		return
	}

	token, err := generateToken(userID, input.Username)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка генерации токена"})
		return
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

	err = bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(input.Password))
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Неверный email или пароль"})
		return
	}

	token, err := generateToken(userID, username)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка генерации токена"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"id": userID, "username": username, "token": token, "message": "Вход успешен"})
}

func logout(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"message": "Выход успешен"})
}

func getMe(c *gin.Context) {
	userID := c.GetInt("user_id")

	var user UserProfile
	err := db.QueryRow(`SELECT u.id, u.username, u.email, u.avatar,
		(SELECT COUNT(*) FROM subscriptions WHERE subscribed_to = u.id) as subscribers,
		(SELECT COALESCE(SUM(v.views), 0) FROM videos v WHERE v.user_id = u.id) as total_views,
		(SELECT COUNT(*) FROM videos WHERE user_id = u.id) as total_videos,
		u.description, u.created_at
		FROM users u WHERE u.id = $1`, userID).Scan(&user.ID, &user.Username, &user.Email, &user.Avatar,
		&user.Subscribers, &user.TotalViews, &user.TotalVideos, &user.Description, &user.JoinedDate)

	if err != nil {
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
		})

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

		c.Set("user_id", claims.UserID)
		c.Set("username", claims.Username)
		c.Next()
	}
}

func generateToken(userID int, username string) (string, error) {
	claims := Claims{
		UserID:   userID,
		Username: username,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour * 30)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtSecret)
}

func uploadVideo(c *gin.Context) {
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

	if title == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Название обязательно"})
		return
	}

	fileExt := filepath.Ext(header.Filename)
	fileName := fmt.Sprintf("video_%d_%s%s", userID, title, fileExt)
	filePath := "/app/storage/videos/" + fileName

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

	thumbnailPath := "/videos/" + fileName

	duration := 60
	if isShort {
		duration = 45
	}

	var videoID int
	err = db.QueryRow(`INSERT INTO videos (user_id, title, description, file_path, thumbnail_path, duration, views, likes, dislikes, is_short)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
		userID, title, description, "/videos/"+fileName, thumbnailPath, duration, 0, 0, 0, isShort).Scan(&videoID)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка сохранения в БД: " + err.Error()})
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
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, videos)
}

func getShorts(c *gin.Context) {
	videos, err := fetchVideos("TRUE")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, videos)
}

func fetchVideos(isShort string) ([]Video, error) {
	query := `SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path, 
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id WHERE v.is_short = $1 ORDER BY v.created_at DESC`
	rows, err := db.Query(query, isShort)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var videos []Video
	for rows.Next() {
		var v Video
		err := rows.Scan(&v.ID, &v.UserID, &v.Username, &v.Title, &v.Description,
			&v.FilePath, &v.Thumbnail, &v.Duration, &v.Views, &v.Likes, &v.Dislikes, &v.IsShort)
		if err != nil {
			return nil, err
		}
		v.Tags, _ = fetchTags(v.ID)
		videos = append(videos, v)
	}
	return videos, nil
}

func getVideoByID(c *gin.Context) {
	id := c.Param("id")
	var v Video
	err := db.QueryRow(`SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id WHERE v.id = $1`, id).Scan(&v.ID, &v.UserID, &v.Username, &v.Title, &v.Description,
		&v.FilePath, &v.Thumbnail, &v.Duration, &v.Views, &v.Likes, &v.Dislikes, &v.IsShort)

	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Video not found"})
		return
	}

	v.Tags, _ = fetchTags(v.ID)
	c.JSON(http.StatusOK, v)
}

func fetchTags(videoID int) ([]string, error) {
	query := `SELECT t.name FROM tags t JOIN video_tags vt ON t.id = vt.tag_id WHERE vt.video_id = $1`
	rows, err := db.Query(query, videoID)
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
	return tags, nil
}

func getUserProfile(c *gin.Context) {
	userID := c.Param("id")

	var profile UserProfile
	err := db.QueryRow(`SELECT u.id, u.username, u.email, u.avatar,
		(SELECT COUNT(*) FROM subscriptions WHERE subscribed_to = u.id) as subscribers,
		(SELECT COALESCE(SUM(v.views), 0) FROM videos v WHERE v.user_id = u.id) as total_views,
		(SELECT COUNT(*) FROM videos WHERE user_id = u.id) as total_videos,
		u.description, u.created_at
		FROM users u WHERE u.id = $1`, userID).Scan(&profile.ID, &profile.Username, &profile.Email, &profile.Avatar,
		&profile.Subscribers, &profile.TotalViews, &profile.TotalVideos, &profile.Description, &profile.JoinedDate)

	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	c.JSON(http.StatusOK, profile)
}

func getUserVideos(c *gin.Context) {
	userID := c.Param("id")

	query := `SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path, 
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id WHERE v.user_id = $1 ORDER BY v.created_at DESC`
	rows, err := db.Query(query, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	var videos []Video
	for rows.Next() {
		var v Video
		err := rows.Scan(&v.ID, &v.UserID, &v.Username, &v.Title, &v.Description,
			&v.FilePath, &v.Thumbnail, &v.Duration, &v.Views, &v.Likes, &v.Dislikes, &v.IsShort)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		v.Tags, _ = fetchTags(v.ID)
		videos = append(videos, v)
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

	query := `SELECT DISTINCT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id
		JOIN video_tags vt ON v.id = vt.video_id JOIN tags t ON vt.tag_id = t.id
		WHERE t.name = ANY(string_to_array($1, ',')) ORDER BY v.likes DESC LIMIT 10`
	rows, err := db.Query(query, tags)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	var videos []Video
	for rows.Next() {
		var v Video
		err := rows.Scan(&v.ID, &v.UserID, &v.Username, &v.Title, &v.Description,
			&v.FilePath, &v.Thumbnail, &v.Duration, &v.Views, &v.Likes, &v.Dislikes, &v.IsShort)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		v.Tags, _ = fetchTags(v.ID)
		videos = append(videos, v)
	}
	c.JSON(http.StatusOK, videos)
}

func searchVideos(c *gin.Context) {
	q := c.Query("q")
	if q == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Query parameter 'q' is required"})
		return
	}

	query := `SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v JOIN users u ON v.user_id = u.id
		WHERE v.title ILIKE $1 OR v.description ILIKE $1 ORDER BY v.views DESC LIMIT 20`
	rows, err := db.Query(query, "%"+q+"%")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	var videos []Video
	for rows.Next() {
		var v Video
		err := rows.Scan(&v.ID, &v.UserID, &v.Username, &v.Title, &v.Description,
			&v.FilePath, &v.Thumbnail, &v.Duration, &v.Views, &v.Likes, &v.Dislikes, &v.IsShort)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		v.Tags, _ = fetchTags(v.ID)
		videos = append(videos, v)
	}
	c.JSON(http.StatusOK, videos)
}

type LikeInput struct {
	VideoID  int `json:"video_id"`
	LikeType int `json:"like_type"`
}

func likeVideo(c *gin.Context) {
	userID := c.GetInt("user_id")

	var input LikeInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверные данные"})
		return
	}

	var exists int
	err := db.QueryRow("SELECT COUNT(*) FROM videos WHERE id = $1", input.VideoID).Scan(&exists)
	if err != nil || exists == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Видео не найдено"})
		return
	}

	var existingLike int
	err = db.QueryRow("SELECT like_type FROM video_likes WHERE user_id = $1 AND video_id = $2", userID, input.VideoID).Scan(&existingLike)

	if err == sql.ErrNoRows {
		if input.LikeType != 0 {
			_, err = db.Exec("INSERT INTO video_likes (user_id, video_id, like_type) VALUES ($1, $2, $3)", userID, input.VideoID, input.LikeType)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка сохранения лайка"})
				return
			}
		}
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка базы данных"})
		return
	} else {
		if input.LikeType == 0 {
			_, err = db.Exec("DELETE FROM video_likes WHERE user_id = $1 AND video_id = $2", userID, input.VideoID)
		} else {
			_, err = db.Exec("UPDATE video_likes SET like_type = $1 WHERE user_id = $2 AND video_id = $3", input.LikeType, userID, input.VideoID)
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка обновления лайка"})
			return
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

	var likes, dislikes int
	var userLike int = 0

	db.QueryRow("SELECT COALESCE(SUM(CASE WHEN like_type = 1 THEN 1 ELSE 0 END), 0), COALESCE(SUM(CASE WHEN like_type = -1 THEN 1 ELSE 0 END), 0) FROM video_likes WHERE video_id = $1", videoID).Scan(&likes, &dislikes)

	if userID > 0 {
		db.QueryRow("SELECT like_type FROM video_likes WHERE user_id = $1 AND video_id = $2", userID, videoID).Scan(&userLike)
	}

	c.JSON(http.StatusOK, gin.H{"likes": likes, "dislikes": dislikes, "user_like": userLike})
}

func updateVideoLikes(videoID int) {
	var likes, dislikes int
	db.QueryRow("SELECT COALESCE(SUM(CASE WHEN like_type = 1 THEN 1 ELSE 0 END), 0), COALESCE(SUM(CASE WHEN like_type = -1 THEN 1 ELSE 0 END), 0) FROM video_likes WHERE video_id = $1", videoID).Scan(&likes, &dislikes)
	db.Exec("UPDATE videos SET likes = $1, dislikes = $2 WHERE id = $3", likes, dislikes, videoID)
}

type RecoverInput struct {
	Email string `json:"email"`
}

func recoverPassword(c *gin.Context) {
	var input RecoverInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверные данные"})
		return
	}

	var userID int
	var username string
	err := db.QueryRow("SELECT id, username FROM users WHERE email = $1", input.Email).Scan(&userID, &username)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Пользователь не найден"})
		return
	}

	defaultPassword := "smotrub123"
	hashedPassword, _ := bcrypt.GenerateFromPassword([]byte(defaultPassword), bcrypt.DefaultCost)
	db.Exec("UPDATE users SET password_hash = $1 WHERE id = $2", string(hashedPassword), userID)

	c.JSON(http.StatusOK, gin.H{"password": defaultPassword, "message": fmt.Sprintf("Пароль для %s восстановлен", username)})
}

type CommentInput struct {
	VideoID int    `json:"video_id"`
	Content string `json:"content"`
}

func getVideoComments(c *gin.Context) {
	videoID := c.Param("id")

	query := `SELECT c.id, c.user_id, u.username, c.content, c.created_at
		FROM comments c JOIN users u ON c.user_id = u.id
		WHERE c.video_id = $1 ORDER BY c.created_at DESC`

	rows, err := db.Query(query, videoID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	type Comment struct {
		ID        int    `json:"id"`
		UserID    int    `json:"user_id"`
		Username  string `json:"username"`
		Content   string `json:"content"`
		CreatedAt string `json:"created_at"`
	}

	var comments []Comment
	for rows.Next() {
		var comment Comment
		err := rows.Scan(&comment.ID, &comment.UserID, &comment.Username, &comment.Content, &comment.CreatedAt)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		comments = append(comments, comment)
	}

	c.JSON(http.StatusOK, comments)
}

func addComment(c *gin.Context) {
	userID := c.GetInt("user_id")
	username := c.GetString("username")

	var input CommentInput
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
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка сохранения комментария: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"id": commentID, "user_id": userID, "username": username, "content": input.Content, "message": "Комментарий добавлен"})
}

func deleteComment(c *gin.Context) {
	userID := c.GetInt("user_id")
	commentID := c.Param("id")

	var exists int
	err := db.QueryRow("SELECT COUNT(*) FROM comments WHERE id = $1 AND user_id = $2", commentID, userID).Scan(&exists)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка базы данных"})
		return
	}
	if exists == 0 {
		c.JSON(http.StatusForbidden, gin.H{"error": "Нельзя удалить чужой комментарий"})
		return
	}

	_, err = db.Exec("DELETE FROM comments WHERE id = $1 AND user_id = $2", commentID, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка удаления комментария"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Комментарий удалён"})
}

func incrementView(c *gin.Context) {
	videoID := c.Param("id")

	_, err := db.Exec("UPDATE videos SET views = views + 1 WHERE id = $1", videoID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка обновления просмотров"})
		return
	}

	var views int
	db.QueryRow("SELECT views FROM videos WHERE id = $1", videoID).Scan(&views)

	c.JSON(http.StatusOK, gin.H{"views": views})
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
	db.QueryRow("SELECT COUNT(*) FROM users WHERE id = $1", input.AuthorID).Scan(&exists)
	if exists == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Пользователь не найден"})
		return
	}

	var subscribed bool
	db.QueryRow("SELECT COUNT(*) > 0 FROM subscriptions WHERE subscriber_id = $1 AND subscribed_to = $2", userID, input.AuthorID).Scan(&subscribed)

	if subscribed {
		db.Exec("DELETE FROM subscriptions WHERE subscriber_id = $1 AND subscribed_to = $2", userID, input.AuthorID)
		c.JSON(http.StatusOK, gin.H{"subscribed": false, "message": "Вы отписались"})
	} else {
		db.Exec("INSERT INTO subscriptions (subscriber_id, subscribed_to) VALUES ($1, $2)", userID, input.AuthorID)
		c.JSON(http.StatusOK, gin.H{"subscribed": true, "message": "Вы подписались"})
	}
}

func getSubscribers(c *gin.Context) {
	userID := c.Param("id")

	query := `SELECT u.id, u.username, u.avatar
		FROM users u
		JOIN subscriptions s ON u.id = s.subscriber_id
		WHERE s.subscribed_to = $1
		ORDER BY s.created_at DESC`

	rows, err := db.Query(query, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	type Subscriber struct {
		ID       int    `json:"id"`
		Username string `json:"username"`
		Avatar   string `json:"avatar"`
	}

	var subscribers []Subscriber
	for rows.Next() {
		var sub Subscriber
		err := rows.Scan(&sub.ID, &sub.Username, &sub.Avatar)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		subscribers = append(subscribers, sub)
	}

	c.JSON(http.StatusOK, subscribers)
}

func checkSubscription(c *gin.Context) {
	userID := c.GetInt("user_id")
	authorID := c.Param("id")

	var subscribed bool
	db.QueryRow("SELECT COUNT(*) > 0 FROM subscriptions WHERE subscriber_id = $1 AND subscribed_to = $2", userID, authorID).Scan(&subscribed)

	c.JSON(http.StatusOK, gin.H{"subscribed": subscribed})
}

func getFeed(c *gin.Context) {
	userID := c.GetInt("user_id")

	query := `SELECT v.id, v.user_id, u.username, v.title, v.description, v.file_path,
		v.thumbnail_path, v.duration, v.views, v.likes, v.dislikes, v.is_short
		FROM videos v
		JOIN users u ON v.user_id = u.id
		JOIN subscriptions s ON v.user_id = s.subscribed_to
		WHERE s.subscriber_id = $1
		ORDER BY v.created_at DESC
		LIMIT 20`

	rows, err := db.Query(query, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	var videos []Video
	for rows.Next() {
		var v Video
		err := rows.Scan(&v.ID, &v.UserID, &v.Username, &v.Title, &v.Description,
			&v.FilePath, &v.Thumbnail, &v.Duration, &v.Views, &v.Likes, &v.Dislikes, &v.IsShort)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		v.Tags, _ = fetchTags(v.ID)
		videos = append(videos, v)
	}

	c.JSON(http.StatusOK, videos)
}
