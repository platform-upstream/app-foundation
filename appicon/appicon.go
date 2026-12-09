// Package appicon fetches an app's icon on the server, checks it, caches it and serves it under
// the caller's own origin, so a list of apps (a start page, a service list) shows each app's real
// icon without the browser fetching another domain: no CSP change, no Cloudflare Access sign-in
// on a foreign origin.
//
// The caller names the apps it may fetch: Options.Resolve maps a key (an app, an ingress entry)
// to its base URL, normally the Service behind the app's ingress inside the cluster
// (http://web.paper.svc.cluster.local:8080). Nothing else is ever fetched: the key from the
// request only selects among those targets (SSRF). The dialer refuses loopback, link-local
// (cloud metadata), multicast and unspecified addresses; a redirect stays on the same host.
//
// Per app the first path that answers with an icon wins: /pwa/icon-180.png and /pwa/icon.svg
// (every app on the foundation ships both), then /apple-touch-icon.png and /favicon.ico (other
// apps). An answer counts when it is 200, at most MaxBytes (256 KiB) and really is a PNG, JPEG,
// ICO or SVG by its first bytes (an SPA that answers every path with its index.html is skipped).
// An SVG is rebuilt from an allowlist of elements and attributes (no scripts, no event handlers,
// no external references, no styles that load anything) and served with a CSP that forbids
// everything but inline styles.
//
// Icons live in memory and, with Options.Dir, in files that survive a restart. An icon older than
// Options.Refresh (a day) is served as it is while a fresh copy is fetched in the background (with
// the app's ETag, a 304 keeps it); an app without an icon is asked again after Options.Retry (an
// hour). Serve answers with an ETag of the icon's bytes (304 on If-None-Match) and 204 No Content
// when there is none: the <img> fails as on a 404, so the frontend shows its fallback glyph, but
// the browser logs no failed request in the console (a 404 is one console error per tile).
//
//	icons, err := appicon.New(appicon.Options{Dir: "/data/icons", Resolve: func(key string) (string, bool) {
//		app, ok := apps[key]
//		return app.Service, ok
//	}})
//	mux.HandleFunc("GET /api/v1/apps/{key}/icon", func(w http.ResponseWriter, r *http.Request) {
//		icons.Serve(w, r, r.PathValue("key"))
//	})
package appicon

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	_ "image/jpeg" // DecodeConfig for apple-touch-icons in JPEG
	_ "image/png"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"syscall"
	"time"
)

// DefaultPaths are tried in order: the foundation's PWA icons first, then the usual places of
// other apps.
var DefaultPaths = []string{"/pwa/icon-180.png", "/pwa/icon.svg", "/apple-touch-icon.png", "/favicon.ico"}

// MaxBytes bounds one icon.
const MaxBytes = 256 << 10

// ErrNotFound: the app has no icon (none of the paths answered with one), or the key is unknown.
var ErrNotFound = errors.New("appicon: no icon")

// Options configure New. Resolve is required.
type Options struct {
	// Resolve maps a key to the app's base URL (http or https, a path prefix allowed). Only
	// these URLs are fetched; false: unknown key.
	Resolve func(key string) (base string, ok bool)
	// Dir keeps the icons across restarts ("" memory only). Created if missing.
	Dir string
	// Refresh: an icon older than this is fetched again in the background (default 24h).
	Refresh time.Duration
	// Retry: an app without an icon is asked again after this (default 1h).
	Retry time.Duration
	// Paths overrides DefaultPaths.
	Paths []string
	// Timeout of one fetch (default 5s).
	Timeout time.Duration
	// AllowLoopback lets the dialer reach 127.0.0.1 and ::1 (tests, a local run).
	AllowLoopback bool
	// Client replaces the guarded client (tests). Its transport must guard the targets itself.
	Client *http.Client
	// Now for tests.
	Now func() time.Time
}

// Icon is a checked icon.
type Icon struct {
	Body    []byte
	Type    string // image/png, image/jpeg, image/x-icon or image/svg+xml
	ETag    string // of the bytes, quoted
	Fetched time.Time
}

type entry struct {
	Icon
	Path     string    `json:"path"`     // the path that answered
	Upstream string    `json:"upstream"` // the app's ETag, for a conditional refresh
	Checked  time.Time `json:"checked"`  // last fetch attempt (a miss: when to ask again)
	Missing  bool      `json:"missing"`
}

// Icons fetches, caches and serves app icons. Safe for concurrent use.
type Icons struct {
	o        Options
	client   *http.Client
	mu       sync.Mutex
	entries  map[string]*entry
	inflight map[string]chan struct{}
}

var keyPattern = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$`)

// New checks the options and loads nothing yet (files are read on first use of a key).
func New(o Options) (*Icons, error) {
	if o.Resolve == nil {
		return nil, errors.New("appicon: Options.Resolve is required")
	}
	if o.Refresh <= 0 {
		o.Refresh = 24 * time.Hour
	}
	if o.Retry <= 0 {
		o.Retry = time.Hour
	}
	if len(o.Paths) == 0 {
		o.Paths = DefaultPaths
	}
	if o.Timeout <= 0 {
		o.Timeout = 5 * time.Second
	}
	if o.Now == nil {
		o.Now = time.Now
	}
	if o.Dir != "" {
		if err := os.MkdirAll(o.Dir, 0o700); err != nil {
			return nil, fmt.Errorf("appicon: %w", err)
		}
	}
	client := o.Client
	if client == nil {
		client = guardedClient(o.AllowLoopback, o.Timeout)
	}
	return &Icons{o: o, client: client, entries: map[string]*entry{}, inflight: map[string]chan struct{}{}}, nil
}

// errBlocked: the dialer refused the address.
var errBlocked = errors.New("appicon: address not allowed")

// blocked reports addresses an icon fetch must never reach: loopback (unless allowed),
// link-local (169.254/16 with the cloud metadata service, fe80::/10), multicast, unspecified.
func blocked(ip net.IP, loopback bool) bool {
	if ip4 := ip.To4(); ip4 != nil {
		ip = ip4
	}
	return (ip.IsLoopback() && !loopback) || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsInterfaceLocalMulticast() || ip.IsMulticast() || ip.IsUnspecified()
}

func guardedClient(loopback bool, timeout time.Duration) *http.Client {
	dialer := &net.Dialer{
		Timeout: timeout,
		// Checked after name resolution, on the address really dialled (no DNS rebinding)
		Control: func(_, address string, _ syscall.RawConn) error {
			host, _, err := net.SplitHostPort(address)
			if err != nil {
				return err
			}
			ip := net.ParseIP(host)
			if ip == nil || blocked(ip, loopback) {
				return fmt.Errorf("%w: %s", errBlocked, host)
			}
			return nil
		},
	}
	transport := &http.Transport{
		Proxy:                  nil, // never through a proxy: the guard would see the proxy only
		DialContext:            dialer.DialContext,
		ForceAttemptHTTP2:      true,
		MaxIdleConns:           16,
		IdleConnTimeout:        30 * time.Second,
		TLSHandshakeTimeout:    timeout,
		ResponseHeaderTimeout:  timeout,
		MaxResponseHeaderBytes: 32 << 10,
	}
	return &http.Client{
		Transport: transport,
		Timeout:   timeout,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 3 {
				return errors.New("appicon: too many redirects")
			}
			if req.URL.Scheme != via[0].URL.Scheme || req.URL.Host != via[0].URL.Host {
				return errors.New("appicon: redirect to another host")
			}
			return nil
		},
	}
}

// Get returns the key's icon: from memory or file while fresh, stale while a fresh copy is
// fetched in the background, else fetched now. ErrNotFound when the app has none or the key is
// unknown.
func (i *Icons) Get(ctx context.Context, key string) (Icon, error) {
	if !keyPattern.MatchString(key) {
		return Icon{}, ErrNotFound
	}
	base, ok := i.o.Resolve(key)
	if !ok {
		return Icon{}, ErrNotFound
	}
	e := i.load(key)
	now := i.o.Now()
	switch {
	case e != nil && !e.Missing && now.Sub(e.Checked) < i.o.Refresh:
		return e.Icon, nil
	case e != nil && !e.Missing:
		// Stale: serve it, refresh in the background
		go i.refresh(context.WithoutCancel(ctx), key, base)
		return e.Icon, nil
	case e != nil && now.Sub(e.Checked) < i.o.Retry:
		return Icon{}, ErrNotFound
	}
	i.refresh(ctx, key, base)
	if e := i.load(key); e != nil && !e.Missing {
		return e.Icon, nil
	}
	return Icon{}, ErrNotFound
}

// refresh fetches once per key at a time; a second caller waits for the first.
func (i *Icons) refresh(ctx context.Context, key, base string) {
	i.mu.Lock()
	if wait, ok := i.inflight[key]; ok {
		i.mu.Unlock()
		select {
		case <-wait:
		case <-ctx.Done():
		}
		return
	}
	done := make(chan struct{})
	i.inflight[key] = done
	old := i.entries[key]
	i.mu.Unlock()
	defer func() {
		i.mu.Lock()
		delete(i.inflight, key)
		i.mu.Unlock()
		close(done)
	}()
	ctx, cancel := context.WithTimeout(ctx, 4*i.o.Timeout)
	defer cancel()
	next := i.fetch(ctx, base, old)
	if next == nil {
		return // the app did not answer at all: keep what there is, ask again next time
	}
	i.mu.Lock()
	i.entries[key] = next
	i.mu.Unlock()
	i.save(key, next)
}

// fetch tries the paths in order; nil when no path could be asked (the app is down), a missing
// entry when it answered without an icon. A 304 on the path of the old icon keeps it.
func (i *Icons) fetch(ctx context.Context, base string, old *entry) *entry {
	root, err := url.Parse(base)
	if err != nil || (root.Scheme != "http" && root.Scheme != "https") || root.Host == "" || root.User != nil {
		return &entry{Checked: i.o.Now(), Missing: true}
	}
	reached := false
	for _, p := range i.o.Paths {
		u := *root
		u.Path = path.Join("/", root.Path, p)
		u.RawQuery, u.Fragment = "", ""
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, u.String(), nil)
		if err != nil {
			continue
		}
		req.Header.Set("Accept", "image/png,image/svg+xml,image/*;q=0.8")
		req.Header.Set("User-Agent", "appicon")
		if old != nil && !old.Missing && old.Path == p && old.Upstream != "" {
			req.Header.Set("If-None-Match", old.Upstream)
		}
		resp, err := i.client.Do(req)
		if err != nil {
			continue
		}
		reached = true
		if resp.StatusCode == http.StatusNotModified && old != nil && !old.Missing && old.Path == p {
			resp.Body.Close()
			kept := *old
			kept.Checked = i.o.Now()
			return &kept
		}
		body, err := io.ReadAll(io.LimitReader(resp.Body, MaxBytes+1))
		resp.Body.Close()
		if err != nil || resp.StatusCode != http.StatusOK || len(body) > MaxBytes {
			continue
		}
		kind, clean, ok := Check(body)
		if !ok {
			continue
		}
		sum := sha256.Sum256(clean)
		now := i.o.Now()
		return &entry{
			Icon:     Icon{Body: clean, Type: kind, ETag: `"` + hex.EncodeToString(sum[:12]) + `"`, Fetched: now},
			Path:     p,
			Upstream: resp.Header.Get("ETag"),
			Checked:  now,
		}
	}
	if !reached && old != nil {
		return nil // the app is down: keep the icon there is
	}
	return &entry{Checked: i.o.Now(), Missing: true}
}

// Check tells an icon by its bytes and returns what may be served: PNG, JPEG and ICO as they
// are (PNG and JPEG with a readable header of at most 1024 px a side), SVG rebuilt by Sanitize.
func Check(body []byte) (kind string, clean []byte, ok bool) {
	if len(body) == 0 || len(body) > MaxBytes {
		return "", nil, false
	}
	switch {
	case len(body) > 8 && string(body[:8]) == "\x89PNG\r\n\x1a\n":
		return "image/png", body, saneRaster(body)
	case len(body) > 3 && body[0] == 0xFF && body[1] == 0xD8 && body[2] == 0xFF:
		return "image/jpeg", body, saneRaster(body)
	case len(body) > 6 && body[0] == 0 && body[1] == 0 && body[2] == 1 && body[3] == 0 && (body[4] != 0 || body[5] != 0):
		// ICONDIR: reserved 0, type 1 (icon), at least one image
		return "image/x-icon", body, true
	}
	if looksSVG(body) {
		svg, err := Sanitize(body)
		if err != nil {
			return "", nil, false
		}
		return "image/svg+xml", svg, true
	}
	return "", nil, false
}

func looksSVG(body []byte) bool {
	s := strings.TrimSpace(strings.TrimPrefix(string(body[:min(len(body), 512)]), "\ufeff"))
	return strings.HasPrefix(s, "<?xml") || strings.HasPrefix(s, "<svg") || strings.HasPrefix(s, "<!--")
}

// Serve writes the key's icon (ETag, 304 on If-None-Match, a day in the browser's cache) or, when
// the app has none (or the key is unknown), 204 No Content without a body: an <img> fires its error
// event (LogoTile shows its fallback) and the browser logs nothing, where a 404 is a console error
// per tile (F169). An SVG goes out with a CSP that forbids scripts and loading anything.
func (i *Icons) Serve(w http.ResponseWriter, r *http.Request, key string) {
	icon, err := i.Get(r.Context(), key)
	h := w.Header()
	h.Set("X-Content-Type-Options", "nosniff")
	if err != nil {
		h.Set("Cache-Control", "private, max-age=300")
		w.WriteHeader(http.StatusNoContent)
		return
	}
	h.Set("Cache-Control", "private, max-age=86400")
	h.Set("ETag", icon.ETag)
	h.Set("Content-Type", icon.Type)
	if icon.Type == "image/svg+xml" {
		h.Set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox")
	}
	if match := r.Header.Get("If-None-Match"); match != "" && etagMatch(match, icon.ETag) {
		w.WriteHeader(http.StatusNotModified)
		return
	}
	if r.Method == http.MethodHead {
		return
	}
	_, _ = w.Write(icon.Body)
}

func etagMatch(header, etag string) bool {
	for _, part := range strings.Split(header, ",") {
		part = strings.TrimPrefix(strings.TrimSpace(part), "W/")
		if part == etag || part == "*" {
			return true
		}
	}
	return false
}

// file returns the cache file of a key (its hash: no key reaches the file system as a name).
func (i *Icons) file(key string) string {
	sum := sha256.Sum256([]byte(key))
	return filepath.Join(i.o.Dir, hex.EncodeToString(sum[:16])+".json")
}

// load returns the memory entry, else the file's (checked again: a file is not trusted more
// than the network).
func (i *Icons) load(key string) *entry {
	i.mu.Lock()
	e := i.entries[key]
	i.mu.Unlock()
	if e != nil || i.o.Dir == "" {
		return e
	}
	data, err := os.ReadFile(i.file(key))
	if err != nil || len(data) > 2*MaxBytes+4096 {
		return nil
	}
	var f entry
	if json.Unmarshal(data, &f) != nil {
		return nil
	}
	if !f.Missing {
		kind, clean, ok := Check(f.Body)
		if !ok {
			return nil
		}
		f.Type, f.Body = kind, clean
	}
	i.mu.Lock()
	if cur := i.entries[key]; cur != nil {
		i.mu.Unlock()
		return cur
	}
	i.entries[key] = &f
	i.mu.Unlock()
	return &f
}

func (i *Icons) save(key string, e *entry) {
	if i.o.Dir == "" {
		return
	}
	data, err := json.Marshal(e)
	if err != nil {
		return
	}
	tmp, err := os.CreateTemp(i.o.Dir, ".icon-*")
	if err != nil {
		return
	}
	_, werr := tmp.Write(data)
	cerr := tmp.Close()
	if werr != nil || cerr != nil {
		os.Remove(tmp.Name())
		return
	}
	if os.Rename(tmp.Name(), i.file(key)) != nil {
		os.Remove(tmp.Name())
	}
}

// saneRaster: the header decodes and the picture is at most 1024 px a side.
func saneRaster(body []byte) bool {
	cfg, _, err := image.DecodeConfig(bytes.NewReader(body))
	return err == nil && cfg.Width > 0 && cfg.Height > 0 && cfg.Width <= 1024 && cfg.Height <= 1024
}
