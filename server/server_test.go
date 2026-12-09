package server

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"
	"time"
)

func TestNewUsesBoundedDefaults(t *testing.T) {
	srv := New("127.0.0.1:8080", http.NotFoundHandler())
	if srv.ReadHeaderTimeout != DefaultReadHeaderTimeout || srv.ReadTimeout != DefaultReadTimeout || srv.WriteTimeout != DefaultWriteTimeout || srv.IdleTimeout != DefaultIdleTimeout || srv.MaxHeaderBytes != DefaultMaxHeaderBytes {
		t.Fatalf("unexpected server defaults: %#v", srv)
	}
}

func TestRunRejectsNilServer(t *testing.T) {
	if err := Run(context.Background(), nil); err == nil {
		t.Fatal("Run accepted nil server")
	}
}

func TestServeRejectsNilListener(t *testing.T) {
	if err := Serve(context.Background(), New("127.0.0.1:0", http.NotFoundHandler()), nil); err == nil {
		t.Fatal("Serve accepted nil listener")
	}
}

func TestHealth(t *testing.T) {
	for _, handler := range []http.Handler{
		Health(),
		Health(func(context.Context) error { return errors.New("legacy dependency failure") }),
	} {
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/healthz", nil))
		if w.Code != http.StatusOK || w.Body.String() != `{"ok":true}`+"\n" || w.Header().Get("Cache-Control") != "no-store" || w.Header().Get("Content-Type") != "application/json; charset=utf-8" {
			t.Fatalf("health = %d %q %#v", w.Code, w.Body.String(), w.Header())
		}
	}
}

func TestServeGracefullyFinishesActiveRequest(t *testing.T) {
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	entered := make(chan struct{})
	release := make(chan struct{})
	srv := New(listener.Addr().String(), http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		close(entered)
		<-release
		_, _ = io.WriteString(w, "done")
	}))
	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan error, 1)
	go func() { done <- Serve(ctx, srv, listener) }()

	response := make(chan error, 1)
	go func() {
		resp, err := http.Get("http://" + listener.Addr().String())
		if err == nil {
			defer resp.Body.Close()
			_, err = io.ReadAll(resp.Body)
		}
		response <- err
	}()
	select {
	case <-entered:
	case <-time.After(2 * time.Second):
		t.Fatal("request did not enter handler")
	}
	cancel()
	select {
	case err := <-done:
		t.Fatalf("Serve returned before active request completed: %v", err)
	case <-time.After(20 * time.Millisecond):
	}
	close(release)
	if err := <-response; err != nil {
		t.Fatalf("request: %v", err)
	}
	if err := <-done; err != nil {
		t.Fatalf("Serve: %v", err)
	}
}

func TestServeForcesCloseAtShutdownDeadline(t *testing.T) {
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	entered := make(chan struct{})
	release := make(chan struct{})
	srv := New(listener.Addr().String(), http.HandlerFunc(func(http.ResponseWriter, *http.Request) {
		close(entered)
		<-release
	}))
	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan error, 1)
	go func() { done <- ServeWithShutdownTimeout(ctx, srv, listener, 30*time.Millisecond) }()

	response := make(chan error, 1)
	go func() {
		resp, err := http.Get("http://" + listener.Addr().String())
		if err == nil {
			defer resp.Body.Close()
			_, err = io.ReadAll(resp.Body)
		}
		response <- err
	}()
	select {
	case <-entered:
	case <-time.After(2 * time.Second):
		t.Fatal("request did not enter handler")
	}
	started := time.Now()
	cancel()
	select {
	case err := <-done:
		if !errors.Is(err, context.DeadlineExceeded) {
			t.Fatalf("ServeWithShutdownTimeout error = %v, want deadline exceeded", err)
		}
		if elapsed := time.Since(started); elapsed < 20*time.Millisecond || elapsed > 500*time.Millisecond {
			t.Fatalf("shutdown elapsed = %v, want bounded near configured deadline", elapsed)
		}
	case <-time.After(time.Second):
		t.Fatal("ServeWithShutdownTimeout exceeded bounded deadline")
	}
	close(release)
	select {
	case <-response:
	case <-time.After(time.Second):
		t.Fatal("client did not return after forced close")
	}
}

func TestServeRejectsInvalidShutdownTimeout(t *testing.T) {
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer listener.Close()
	err = ServeWithShutdownTimeout(context.Background(), New(listener.Addr().String(), http.NotFoundHandler()), listener, 0)
	if err == nil {
		t.Fatal("ServeWithShutdownTimeout accepted zero timeout")
	}
}

func TestReady(t *testing.T) {
	failing := func(context.Context) error { return errors.New("db at /data/secret.sqlite is locked") }
	passing := func(context.Context) error { return nil }
	bounded := func(ctx context.Context) error {
		if _, ok := ctx.Deadline(); !ok {
			return errors.New("no deadline")
		}
		return nil
	}
	for name, test := range map[string]struct {
		checks []func(context.Context) error
		code   int
	}{
		"no checks":    {nil, http.StatusOK},
		"all pass":     {[]func(context.Context) error{passing, passing}, http.StatusOK},
		"one fails":    {[]func(context.Context) error{passing, failing}, http.StatusServiceUnavailable},
		"nil check":    {[]func(context.Context) error{nil}, http.StatusServiceUnavailable},
		"panic":        {[]func(context.Context) error{func(context.Context) error { panic("boom") }}, http.StatusServiceUnavailable},
		"has deadline": {[]func(context.Context) error{bounded}, http.StatusOK},
	} {
		w := httptest.NewRecorder()
		Ready(test.checks...).ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/readyz", nil))
		want := `{"ok":true}` + "\n"
		if test.code != http.StatusOK {
			want = `{"ok":false}` + "\n"
		}
		if w.Code != test.code || w.Body.String() != want || w.Header().Get("Cache-Control") != "no-store" {
			t.Errorf("%s: %d %q %#v", name, w.Code, w.Body.String(), w.Header())
		}
	}
}

func TestReadyBoundsAHangingCheck(t *testing.T) {
	release := make(chan struct{})
	defer close(release)
	hanging := func(context.Context) error { <-release; return nil } // ignores its context
	ctx, cancel := context.WithTimeout(context.Background(), 50*time.Millisecond)
	defer cancel()
	start := time.Now()
	w := httptest.NewRecorder()
	Ready(hanging).ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/readyz", nil).WithContext(ctx))
	if w.Code != http.StatusServiceUnavailable || time.Since(start) > ReadyCheckTimeout {
		t.Fatalf("hanging check: %d after %v", w.Code, time.Since(start))
	}
}

// F176: Long lifts the server's read and write limits for one route only. The server's limits
// are cut to 300 ms here (the fields New sets), the slow client and the slow answer take 1.2 s.
func TestLongExtendsOneRoute(t *testing.T) {
	const limit = 300 * time.Millisecond
	const slow = 1200 * time.Millisecond
	upload := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		n, err := io.Copy(io.Discard, r.Body)
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		_, _ = io.WriteString(w, strconv.FormatInt(n, 10))
	})
	answer := http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		time.Sleep(slow)
		_, _ = io.WriteString(w, "done")
	})
	mux := http.NewServeMux()
	mux.Handle("POST /long/upload", Long(upload, 5*time.Second))
	mux.Handle("POST /upload", upload)
	mux.Handle("GET /long/answer", Long(answer, 5*time.Second))
	mux.Handle("GET /answer", answer)
	srv := New("", mux)
	srv.ReadTimeout, srv.WriteTimeout = limit, limit
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	go func() { _ = srv.Serve(listener) }()
	t.Cleanup(func() { _ = srv.Close() })
	base := "http://" + listener.Addr().String()
	// A fresh connection per request: a deadline belongs to its connection
	client := &http.Client{Transport: &http.Transport{DisableKeepAlives: true}, Timeout: 10 * time.Second}

	// The body comes in seven pieces, spread over `slow`
	post := func(path string) (string, error) {
		body, feed := io.Pipe()
		go func() {
			for i := 0; i < 7; i++ {
				if _, err := feed.Write(make([]byte, 1024)); err != nil {
					return
				}
				time.Sleep(slow / 7)
			}
			_ = feed.Close()
		}()
		resp, err := client.Post(base+path, "application/octet-stream", body)
		if err != nil {
			return "", err
		}
		defer resp.Body.Close()
		b, err := io.ReadAll(resp.Body)
		if resp.StatusCode != http.StatusOK {
			return string(b), fmt.Errorf("status %d", resp.StatusCode)
		}
		return string(b), err
	}
	get := func(path string) (string, error) {
		resp, err := client.Get(base + path)
		if err != nil {
			return "", err
		}
		defer resp.Body.Close()
		b, err := io.ReadAll(resp.Body)
		return string(b), err
	}

	if got, err := post("/long/upload"); err != nil || got != "7168" {
		t.Fatalf("slow upload with Long: %q %v", got, err)
	}
	if got, err := post("/upload"); err == nil {
		t.Fatalf("slow upload without Long went through: %q", got)
	}
	if got, err := get("/long/answer"); err != nil || got != "done" {
		t.Fatalf("slow answer with Long: %q %v", got, err)
	}
	if got, err := get("/answer"); err == nil && got == "done" {
		t.Fatal("slow answer without Long went through")
	}
}
