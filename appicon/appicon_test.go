package appicon

import (
	"bytes"
	"context"
	"errors"
	"image"
	"image/color"
	"image/png"
	"net"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func pngIcon(t *testing.T, size int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, size, size))
	for x := range size {
		for y := range size {
			img.Set(x, y, color.RGBA{R: 30, G: 80, B: 200, A: 255})
		}
	}
	var b bytes.Buffer
	if err := png.Encode(&b, img); err != nil {
		t.Fatal(err)
	}
	return b.Bytes()
}

// app is a stand-in app: paths answer with the given bodies (status 200), everything else 404;
// it counts requests per path.
type app struct {
	srv   *httptest.Server
	mu    sync.Mutex
	hits  map[string]int
	files map[string][]byte
	etag  string
	spa   bool // every path answers 200 with an HTML page (an SPA fallback)
}

func newApp(t *testing.T, files map[string][]byte) *app {
	a := &app{hits: map[string]int{}, files: files}
	a.srv = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		a.mu.Lock()
		a.hits[r.URL.Path]++
		body, ok := a.files[r.URL.Path]
		etag, spa := a.etag, a.spa
		a.mu.Unlock()
		if spa {
			w.Header().Set("Content-Type", "text/html")
			_, _ = w.Write([]byte("<!doctype html><html><body>app</body></html>"))
			return
		}
		if !ok {
			http.NotFound(w, r)
			return
		}
		if etag != "" {
			if r.Header.Get("If-None-Match") == etag {
				w.WriteHeader(http.StatusNotModified)
				return
			}
			w.Header().Set("ETag", etag)
		}
		_, _ = w.Write(body)
	}))
	t.Cleanup(a.srv.Close)
	return a
}

func (a *app) count(p string) int { a.mu.Lock(); defer a.mu.Unlock(); return a.hits[p] }
func (a *app) total() int {
	a.mu.Lock()
	defer a.mu.Unlock()
	n := 0
	for _, v := range a.hits {
		n += v
	}
	return n
}

type clock struct {
	mu sync.Mutex
	t  time.Time
}

func (c *clock) now() time.Time      { c.mu.Lock(); defer c.mu.Unlock(); return c.t }
func (c *clock) add(d time.Duration) { c.mu.Lock(); c.t = c.t.Add(d); c.mu.Unlock() }

func icons(t *testing.T, targets map[string]string, o Options) *Icons {
	t.Helper()
	o.Resolve = func(key string) (string, bool) { u, ok := targets[key]; return u, ok }
	o.AllowLoopback = true
	i, err := New(o)
	if err != nil {
		t.Fatal(err)
	}
	return i
}

func serve(i *Icons, key string, header http.Header) *httptest.ResponseRecorder {
	r := httptest.NewRequest(http.MethodGet, "/api/v1/apps/"+key+"/icon", nil)
	for k, v := range header {
		r.Header[k] = v
	}
	w := httptest.NewRecorder()
	i.Serve(w, r, key)
	return w
}

func TestServesThePWAIconWithETag(t *testing.T) {
	icon := pngIcon(t, 180)
	a := newApp(t, map[string][]byte{"/pwa/icon-180.png": icon})
	i := icons(t, map[string]string{"paper": a.srv.URL}, Options{})
	w := serve(i, "paper", nil)
	if w.Code != 200 || w.Header().Get("Content-Type") != "image/png" || !bytes.Equal(w.Body.Bytes(), icon) {
		t.Fatalf("got %d %q (%d bytes)", w.Code, w.Header().Get("Content-Type"), w.Body.Len())
	}
	etag := w.Header().Get("ETag")
	if !strings.HasPrefix(etag, `"`) || w.Header().Get("X-Content-Type-Options") != "nosniff" || !strings.Contains(w.Header().Get("Cache-Control"), "max-age=86400") {
		t.Fatalf("headers %v", w.Header())
	}
	if w := serve(i, "paper", http.Header{"If-None-Match": {etag}}); w.Code != http.StatusNotModified || w.Body.Len() != 0 {
		t.Fatalf("If-None-Match: %d", w.Code)
	}
	if a.total() != 1 {
		t.Fatalf("cached: %d requests to the app, want 1", a.total())
	}
}

func TestFallsBackInOrderAndSanitizesSVG(t *testing.T) {
	svg := []byte(`<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 24 24" onload="alert(1)">` +
		`<script>alert(2)</script><defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs>` +
		`<rect width="24" height="24" fill="url(#g)" style="fill: url(https://evil.example/x)"/>` +
		`<use xlink:href="#g"/><use href="https://evil.example/s.svg#a"/><image href="https://evil.example/p.png"/>` +
		`<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject><a href="javascript:alert(3)"><path d="M0 0h1"/></a></svg>`)
	a := newApp(t, map[string][]byte{"/pwa/icon.svg": svg})
	i := icons(t, map[string]string{"other": a.srv.URL}, Options{})
	w := serve(i, "other", nil)
	if w.Code != 200 || w.Header().Get("Content-Type") != "image/svg+xml" {
		t.Fatalf("got %d %q", w.Code, w.Header().Get("Content-Type"))
	}
	if !strings.Contains(w.Header().Get("Content-Security-Policy"), "default-src 'none'") {
		t.Fatal("an SVG goes out with a CSP")
	}
	got := w.Body.String()
	for _, bad := range []string{"script", "alert", "onload", "evil", "foreignObject", "<image", "<a", "xlink", "javascript"} {
		if strings.Contains(got, bad) {
			t.Errorf("sanitized SVG still holds %q:\n%s", bad, got)
		}
	}
	for _, kept := range []string{`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">`, `fill="url(#g)"`, `<use href="#g">`, `stop-color="#fff"`} {
		if !strings.Contains(got, kept) {
			t.Errorf("sanitized SVG lost %q:\n%s", kept, got)
		}
	}
	if a.count("/pwa/icon-180.png") != 1 || a.count("/apple-touch-icon.png") != 0 {
		t.Fatalf("order: %v", a.hits)
	}
}

func TestAppWithoutIcon(t *testing.T) {
	// An SPA answers every path with its page: no icon, all four paths asked once
	spa := newApp(t, nil)
	spa.spa = true
	// A picture too large, an ICO that is HTML, a PNG that is not one
	odd := newApp(t, map[string][]byte{
		"/pwa/icon-180.png":     bytes.Repeat([]byte("\x89PNG\r\n\x1a\nxxxx"), MaxBytes/8),
		"/pwa/icon.svg":         []byte(`<html><body>not svg</body></html>`),
		"/apple-touch-icon.png": []byte("\x89PNG\r\n\x1a\nbroken"),
		"/favicon.ico":          []byte("<!doctype html>"),
	})
	c := &clock{t: time.Unix(1_800_000_000, 0)}
	i := icons(t, map[string]string{"spa": spa.srv.URL, "odd": odd.srv.URL}, Options{Now: c.now})
	for _, key := range []string{"spa", "odd", "unknown", "../etc", ""} {
		// No icon is 204 without a body (F169): the <img> fails and shows the fallback, the browser
		// logs nothing (a 404 is a console error per tile)
		if w := serve(i, key, nil); w.Code != http.StatusNoContent || w.Body.Len() != 0 || w.Header().Get("Content-Type") != "" || w.Header().Get("ETag") != "" {
			t.Errorf("%q: %d %q %v", key, w.Code, w.Body.String(), w.Header())
		}
	}
	if spa.total() != 4 || odd.total() != 4 {
		t.Fatalf("each path once: spa %d, odd %d", spa.total(), odd.total())
	}
	// A miss is remembered for Retry, then asked again
	serve(i, "spa", nil)
	if spa.total() != 4 {
		t.Fatal("a miss is asked again before Retry")
	}
	c.add(time.Hour + time.Second)
	serve(i, "spa", nil)
	if spa.total() != 8 {
		t.Fatalf("after Retry: %d requests, want 8", spa.total())
	}
}

func TestRefreshInTheBackgroundAndFileCache(t *testing.T) {
	icon := pngIcon(t, 64)
	a := newApp(t, map[string][]byte{"/apple-touch-icon.png": icon})
	a.etag = `"v1"`
	dir := t.TempDir()
	c := &clock{t: time.Unix(1_800_000_000, 0)}
	i := icons(t, map[string]string{"x": a.srv.URL}, Options{Dir: dir, Now: c.now})
	first, err := i.Get(context.Background(), "x")
	if err != nil || first.Type != "image/png" {
		t.Fatal(first.Type, err)
	}
	// A day later: the old icon at once, a conditional fetch behind it (304 keeps it)
	c.add(25 * time.Hour)
	stale, err := i.Get(context.Background(), "x")
	if err != nil || stale.ETag != first.ETag {
		t.Fatal(err)
	}
	deadline := time.Now().Add(5 * time.Second)
	for a.count("/apple-touch-icon.png") < 2 && time.Now().Before(deadline) {
		time.Sleep(10 * time.Millisecond)
	}
	if a.count("/apple-touch-icon.png") != 2 {
		t.Fatalf("background refresh: %v", a.hits)
	}
	// A new process with the app gone: the file still serves the icon
	a.srv.Close()
	again := icons(t, map[string]string{"x": a.srv.URL}, Options{Dir: dir, Now: c.now})
	got, err := again.Get(context.Background(), "x")
	if err != nil || !bytes.Equal(got.Body, icon) || got.ETag != first.ETag {
		t.Fatalf("from the file: %v", err)
	}
	// The app down and the icon stale: it stays
	c.add(48 * time.Hour)
	if got, err := again.Get(context.Background(), "x"); err != nil || !bytes.Equal(got.Body, icon) {
		t.Fatalf("stale while the app is down: %v", err)
	}
}

func TestOneFetchForManyCallers(t *testing.T) {
	var n atomic.Int32
	icon := pngIcon(t, 32)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		n.Add(1)
		time.Sleep(50 * time.Millisecond)
		_, _ = w.Write(icon)
	}))
	defer srv.Close()
	i := icons(t, map[string]string{"k": srv.URL}, Options{})
	var wg sync.WaitGroup
	for range 20 {
		wg.Go(func() {
			if _, err := i.Get(context.Background(), "k"); err != nil {
				t.Error(err)
			}
		})
	}
	wg.Wait()
	if n.Load() != 1 {
		t.Fatalf("%d fetches, want 1", n.Load())
	}
}

func TestOnlyAllowedTargets(t *testing.T) {
	for _, s := range []string{"127.0.0.1", "::1", "169.254.169.254", "fe80::1", "0.0.0.0", "::", "224.0.0.1", "::ffff:127.0.0.1", "::ffff:169.254.169.254"} {
		if !blocked(net.ParseIP(s), false) {
			t.Errorf("%s must be blocked", s)
		}
	}
	for _, s := range []string{"10.43.0.12", "192.168.1.5", "172.16.0.1", "203.0.113.7", "fd00::1"} {
		if blocked(net.ParseIP(s), false) {
			t.Errorf("%s (a cluster or public address) must be allowed", s)
		}
	}
	icon := pngIcon(t, 16)
	a := newApp(t, map[string][]byte{"/pwa/icon-180.png": icon})
	// Without AllowLoopback the guarded dialer refuses the local test server
	strict, err := New(Options{Resolve: func(string) (string, bool) { return a.srv.URL, true }})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := strict.Get(context.Background(), "x"); !errors.Is(err, ErrNotFound) || a.total() != 0 {
		t.Fatalf("loopback reached: %v, %d requests", err, a.total())
	}
	// Bad bases are never fetched
	for _, base := range []string{"file:///etc/passwd", "gopher://x", "http://user:pw@" + strings.TrimPrefix(a.srv.URL, "http://"), "://", ""} {
		i := icons(t, map[string]string{"x": base}, Options{})
		if _, err := i.Get(context.Background(), "x"); !errors.Is(err, ErrNotFound) {
			t.Errorf("%q: %v", base, err)
		}
	}
	if a.total() != 0 {
		t.Fatalf("a bad base reached the app: %v", a.hits)
	}
	// A redirect to another host is not followed
	other := newApp(t, map[string][]byte{"/x.png": icon})
	redirect := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, strings.Replace(other.srv.URL, "127.0.0.1", "localhost", 1)+"/x.png", http.StatusFound)
	}))
	defer redirect.Close()
	i := icons(t, map[string]string{"r": redirect.URL}, Options{})
	if _, err := i.Get(context.Background(), "r"); !errors.Is(err, ErrNotFound) || other.total() != 0 {
		t.Fatalf("redirect followed: %v, %d", err, other.total())
	}
	// A base path prefix is kept (an app under a sub-path)
	sub := newApp(t, map[string][]byte{"/app/pwa/icon-180.png": icon})
	i = icons(t, map[string]string{"s": sub.srv.URL + "/app/"}, Options{})
	if _, err := i.Get(context.Background(), "s"); err != nil {
		t.Fatalf("sub-path: %v", err)
	}
}

func TestSanitizeRefuses(t *testing.T) {
	for name, svg := range map[string]string{
		"doctype":  `<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg">&x;</svg>`,
		"html":     `<html><svg xmlns="http://www.w3.org/2000/svg"/></html>`,
		"foreign":  `<svg xmlns="http://www.w3.org/1999/xhtml"/>`,
		"broken":   `<svg xmlns="http://www.w3.org/2000/svg"><g></svg>`,
		"two":      `<svg xmlns="http://www.w3.org/2000/svg"></svg><svg/>`,
		"deep":     `<svg xmlns="http://www.w3.org/2000/svg">` + strings.Repeat("<g>", 70) + strings.Repeat("</g>", 70) + `</svg>`,
		"textonly": `just text`,
	} {
		if _, err := Sanitize([]byte(svg)); err == nil {
			t.Errorf("%s: accepted", name)
		}
	}
	// Values that load or run are dropped, the element stays
	got, err := Sanitize([]byte(`<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0" fill="url( 'http://x/y')" stroke="url(data:x)" style="background:url(//x)" transform="scale(2)" onclick="x()"/></svg>`))
	if err != nil {
		t.Fatal(err)
	}
	if s := string(got); s != `<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0" transform="scale(2)"></path></svg>` {
		t.Fatalf("got %s", s)
	}
	if kind, _, ok := Check([]byte("\x00\x00\x01\x00\x01\x00rest of an icon")); !ok || kind != "image/x-icon" {
		t.Fatal("ICO by its header")
	}
	if _, _, ok := Check(pngIcon(t, 2048)); ok {
		t.Fatal("a PNG over 1024 px a side")
	}
}
