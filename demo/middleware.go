package demo

import (
	"net"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

// Limits of Middleware. A demo is for a person trying an app, not for load: a client gets
// RequestsPerMinute requests (bursts up to RequestBurst) and WritesPerMinute writes (bursts up
// to WriteBurst); all clients together get GlobalWritesPerMinute writes. A write body is at most
// MaxBody bytes.
const (
	RequestsPerMinute     = 600
	RequestBurst          = 200
	WritesPerMinute       = 60
	WriteBurst            = 20
	GlobalWritesPerMinute = 600
	MaxBody               = 5 << 20
)

// ClientHeader carries the visitor's address when a trusted edge (Cloudflare) sets it; without it
// the peer address counts. A client that forges it only spreads its own budget over names it
// makes up, which the global write limit still caps.
const ClientHeader = "Cf-Connecting-Ip"

// identityHeaders are removed before the app sees a request: demo mode trusts no identity.
var identityHeaders = []string{"Cf-Access-Jwt-Assertion", "Cf-Access-Authenticated-User-Email", "Cf-Access-Client-Id", "Cf-Access-Client-Secret"}

// Middleware wraps the app's handler in demo mode: no indexing (X-Robots-Tag, /robots.txt), no
// identity headers, per-client request and write limits (429 with Retry-After) and capped write
// bodies.
func Middleware(next http.Handler) http.Handler {
	l := newLimiter(time.Now)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Robots-Tag", "noindex, nofollow, noarchive")
		if r.URL.Path == "/robots.txt" {
			w.Header().Set("Content-Type", "text/plain; charset=utf-8")
			_, _ = w.Write([]byte("User-agent: *\nDisallow: /\n"))
			return
		}
		for _, h := range identityHeaders {
			r.Header.Del(h)
		}
		write := r.Method != http.MethodGet && r.Method != http.MethodHead && r.Method != http.MethodOptions
		if wait, ok := l.allow(clientOf(r), write); !ok {
			w.Header().Set("Retry-After", strconv.Itoa(int(wait.Seconds())+1))
			http.Error(w, "Too many requests in this demo. Please wait a moment.", http.StatusTooManyRequests)
			return
		}
		if write {
			if r.ContentLength > MaxBody {
				http.Error(w, "Too large for this demo.", http.StatusRequestEntityTooLarge)
				return
			}
			r.Body = http.MaxBytesReader(w, r.Body, MaxBody)
		}
		next.ServeHTTP(w, r)
	})
}

func clientOf(r *http.Request) string {
	if v := strings.TrimSpace(r.Header.Get(ClientHeader)); v != "" && len(v) <= 64 {
		return v
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

// bucket is a token bucket: capacity burst, refilled at rate tokens per second.
type bucket struct {
	tokens float64
	at     time.Time
}

func (b *bucket) take(now time.Time, rate, burst float64) (time.Duration, bool) {
	if b.at.IsZero() {
		b.tokens, b.at = burst, now
	}
	b.tokens += now.Sub(b.at).Seconds() * rate
	if b.tokens > burst {
		b.tokens = burst
	}
	b.at = now
	if b.tokens >= 1 {
		b.tokens--
		return 0, true
	}
	return time.Duration((1 - b.tokens) / rate * float64(time.Second)), false
}

type client struct{ all, writes bucket }

type limiter struct {
	mu      sync.Mutex
	now     func() time.Time
	clients map[string]*client
	global  bucket
	swept   time.Time
}

func newLimiter(now func() time.Time) *limiter {
	return &limiter{now: now, clients: map[string]*client{}}
}

func (l *limiter) allow(key string, write bool) (time.Duration, bool) {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := l.now()
	if now.Sub(l.swept) > 10*time.Minute {
		for k, c := range l.clients {
			if now.Sub(c.all.at) > 10*time.Minute {
				delete(l.clients, k)
			}
		}
		l.swept = now
	}
	c := l.clients[key]
	if c == nil {
		c = &client{}
		l.clients[key] = c
	}
	if wait, ok := c.all.take(now, RequestsPerMinute/60.0, RequestBurst); !ok {
		return wait, false
	}
	if !write {
		return 0, true
	}
	if wait, ok := c.writes.take(now, WritesPerMinute/60.0, WriteBurst); !ok {
		return wait, false
	}
	return l.global.take(now, GlobalWritesPerMinute/60.0, GlobalWritesPerMinute/6.0)
}
