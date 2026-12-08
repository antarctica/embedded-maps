.PHONY: dev test check build preview

dev: node_modules
	npm run dev

test: node_modules
	npm test

# Add `npm run format:check` once the whole repository is Prettier-formatted.
check: node_modules
	npm run lint
	npm run check-types
	npm test

build: node_modules
	npm run build

preview: build
	npm run preview

node_modules: package-lock.json
	npm ci
	npx playwright install chromium
	@touch node_modules
