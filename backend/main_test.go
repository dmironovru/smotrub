package main

import (
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func TestRandomHex(t *testing.T) {
	for _, byteCount := range []int{1, 8, 16, 32} {
		got := randomHex(byteCount)
		if want := byteCount * 2; len(got) != want {
			t.Errorf("randomHex(%d) length = %d, want %d", byteCount, len(got), want)
		}
		if _, err := hex.DecodeString(got); err != nil {
			t.Errorf("randomHex(%d) = %q is not valid hex: %v", byteCount, got, err)
		}
	}

	seen := make(map[string]bool)
	for i := 0; i < 100; i++ {
		got := randomHex(16)
		if seen[got] {
			t.Fatalf("randomHex(16) returned duplicate value %q on iteration %d", got, i)
		}
		seen[got] = true
	}
}

func TestLoadEnvFile(t *testing.T) {
	const envKey = "SMOTRUB_TEST_ENV_WINS"
	const fileKey = "SMOTRUB_TEST_FROM_FILE"
	const quotedKey = "SMOTRUB_TEST_QUOTED"
	const missingKey = "SMOTRUB_TEST_MISSING"

	// t.Setenv also removes these variables after the test, even when they were unset.
	t.Setenv(envKey, "from-environment")
	t.Setenv(fileKey, "")
	t.Setenv(quotedKey, "")
	t.Setenv(missingKey, "")

	path := filepath.Join(t.TempDir(), "test.env")
	content := strings.Join([]string{
		"# comment line",
		"",
		"export " + fileKey + "=from-file",
		quotedKey + `="quoted value"`,
		envKey + "=from-file-should-not-win",
		"line-without-equals",
	}, "\n") + "\n"
	if err := os.WriteFile(path, []byte(content), 0o600); err != nil {
		t.Fatalf("write env file: %v", err)
	}

	loadEnvFile(path)

	if got := os.Getenv(fileKey); got != "from-file" {
		t.Errorf("%s = %q, want %q", fileKey, got, "from-file")
	}
	if got := os.Getenv(quotedKey); got != "quoted value" {
		t.Errorf("%s = %q, want %q", quotedKey, got, "quoted value")
	}
	if got := os.Getenv(envKey); got != "from-environment" {
		t.Errorf("%s = %q, want existing environment value", envKey, got)
	}
	if got := os.Getenv(missingKey); got != "" {
		t.Errorf("%s = %q, want empty", missingKey, got)
	}

	// A missing file is a no-op.
	t.Setenv(fileKey, "unchanged")
	loadEnvFile(filepath.Join(t.TempDir(), "absent.env"))
	if got := os.Getenv(fileKey); got != "unchanged" {
		t.Errorf("loadEnvFile on missing file changed %s to %q", fileKey, got)
	}
}

func TestStoragePath(t *testing.T) {
	root := t.TempDir()
	oldRoot := storageRoot
	storageRoot = root
	t.Cleanup(func() { storageRoot = oldRoot })

	valid := []struct {
		public string
		want   string
	}{
		{"/videos/video_1.mp4", filepath.Join(root, "videos", "video_1.mp4")},
		{"/thumbnails/thumb_1.jpg", filepath.Join(root, "thumbnails", "thumb_1.jpg")},
		{"/videos/subdir/clip.webm", filepath.Join(root, "videos", "subdir", "clip.webm")},
	}
	for _, tc := range valid {
		got, err := storagePath(tc.public)
		if err != nil {
			t.Errorf("storagePath(%q) returned error: %v", tc.public, err)
			continue
		}
		if got != tc.want {
			t.Errorf("storagePath(%q) = %q, want %q", tc.public, got, tc.want)
		}
		rel, err := filepath.Rel(root, got)
		if err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
			t.Errorf("storagePath(%q) = %q escapes storage root %q", tc.public, got, root)
		}
	}

	invalid := []string{
		"",
		"videos/clip.mp4",
		"/avatars/default.jpg",
		"/etc/passwd",
		"/Videos/clip.mp4",
		`C:\videos\clip.mp4`,
		"/videos/..",
		"/videos/.",
		"/videos/../..",
		"/videos/../secret.mp4",
		"/videos/subdir/../../secret.mp4",
		"/videos//clip.mp4",
		`/videos\clip.mp4`,
		"/thumbnails/..",
	}
	for _, public := range invalid {
		got, err := storagePath(public)
		if err == nil {
			t.Errorf("storagePath(%q) = %q, want error", public, got)
		}
		if got != "" {
			t.Errorf("storagePath(%q) returned path %q together with an error", public, got)
		}
	}
}

func TestRequestIP(t *testing.T) {
	tests := []struct {
		name      string
		forwarded string
		want      string
	}{
		{"first forwarded hop", "203.0.113.9, 10.0.0.1, 192.168.1.2", "203.0.113.9"},
		{"forwarded hop with spaces", " 198.51.100.7 , 10.0.0.1", "198.51.100.7"},
		{"single forwarded hop", "192.0.2.44", "192.0.2.44"},
		{"fallback to client ip", "", "192.0.2.10"},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			c, _ := gin.CreateTestContext(httptest.NewRecorder())
			c.Request = httptest.NewRequest(http.MethodGet, "/", nil)
			c.Request.RemoteAddr = "192.0.2.10:1234"
			if tc.forwarded != "" {
				c.Request.Header.Set("X-Forwarded-For", tc.forwarded)
			}
			if got := requestIP(c); got != tc.want {
				t.Errorf("requestIP() = %q, want %q", got, tc.want)
			}
		})
	}
}

func TestErrorMessage(t *testing.T) {
	const fallback = "Безопасное сообщение"
	if got := errorMessage(nil, fallback); got != fallback {
		t.Errorf("errorMessage(nil) = %q, want %q", got, fallback)
	}
	if got := errorMessage(errors.New("internal secret detail"), fallback); got != fallback {
		t.Errorf("errorMessage(err) = %q, want %q", got, fallback)
	}
}

func TestAuthMiddlewareRejectsInvalidTokens(t *testing.T) {
	oldSecret := jwtSecret
	jwtSecret = []byte("unit-test-secret-at-least-16-bytes")
	t.Cleanup(func() { jwtSecret = oldSecret })

	oldMode := gin.Mode()
	gin.SetMode(gin.TestMode)
	t.Cleanup(func() { gin.SetMode(oldMode) })

	router := gin.New()
	router.GET("/protected", authMiddleware(), func(c *gin.Context) {
		c.String(http.StatusOK, "handler reached")
	})

	wrongSecretToken, err := jwt.NewWithClaims(jwt.SigningMethodHS256, &Claims{
		UserID:   1,
		Username: "user",
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Hour)),
		},
	}).SignedString([]byte("a-completely-different-signing-secret"))
	if err != nil {
		t.Fatalf("create token with wrong secret: %v", err)
	}

	expiredToken, err := jwt.NewWithClaims(jwt.SigningMethodHS256, &Claims{
		UserID:   1,
		Username: "user",
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(-time.Hour)),
		},
	}).SignedString(jwtSecret)
	if err != nil {
		t.Fatalf("create expired token: %v", err)
	}

	tests := []struct {
		name   string
		header string
	}{
		{"missing header", ""},
		{"empty bearer token", "Bearer "},
		{"malformed token", "Bearer not-a-jwt"},
		{"wrong authorization scheme", "Basic dXNlcjpwYXNz"},
		{"wrong signature", "Bearer " + wrongSecretToken},
		{"expired token", "Bearer " + expiredToken},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/protected", nil)
			if tc.header != "" {
				req.Header.Set("Authorization", tc.header)
			}
			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, req)

			if rec.Code != http.StatusUnauthorized {
				t.Fatalf("status = %d, want %d; body = %s", rec.Code, http.StatusUnauthorized, rec.Body.String())
			}
			if strings.Contains(rec.Body.String(), "handler reached") {
				t.Error("protected handler was called for a rejected token")
			}
			var body map[string]string
			if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
				t.Fatalf("decode response body %q: %v", rec.Body.String(), err)
			}
			if body["error"] == "" {
				t.Errorf("response has no error message: %s", rec.Body.String())
			}
		})
	}
}
