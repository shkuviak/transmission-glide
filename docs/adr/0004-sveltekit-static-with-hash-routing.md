# SvelteKit as a static build with hash routing

We use SvelteKit for its conventions, but only as a static client-side app: there are no server routes, form actions or server-side `load` functions, because nothing runs on our side at runtime. Routes use the URL hash (`#/…`) because the daemon returns 404 for paths that are not real files.
