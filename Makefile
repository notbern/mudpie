# Mudpie (Mastodon URL Discussion Protocol) Makefile
# Containerized builds and tests with Podman only

PODMAN ?= podman
IMAGE_NAME ?= mudpie
IMAGE_TAG ?= latest

.PHONY: all help build test clean image sync-versions version screenshots

# Default target
all: build

help:
	@echo "Mudpie Build System (Podman Only)"
	@echo "================================="
	@echo "  make build         - Build artifacts inside Podman container and export to dist/"
	@echo "  make test          - Run test suite inside Podman container"
	@echo "  make screenshots   - Generate extension UI screenshots in docs/screenshots/"
	@echo "  make sync-versions - Sync or bump version across manifests and templates (optional: VERSION=x.y.z|patch|minor|major)"
	@echo "  make version       - Alias for sync-versions (optional: VERSION=x.y.z|patch|minor|major)"
	@echo "  make clean         - Remove build artifacts (dist directory)"
	@echo "  make image         - Build Podman container image ($(IMAGE_NAME):$(IMAGE_TAG))"

image:
	$(PODMAN) build -t $(IMAGE_NAME):$(IMAGE_TAG) .

build: clean image test screenshots version
	mkdir -p dist
	$(PODMAN) run --rm -v $(CURDIR):/app:Z $(IMAGE_NAME):$(IMAGE_TAG) node scripts/build.js

screenshots: image
	$(PODMAN) run --rm -v $(CURDIR):/app:Z $(IMAGE_NAME):$(IMAGE_TAG) node scripts/generate-screenshots.js

test: image
	$(PODMAN) run --rm $(IMAGE_NAME):$(IMAGE_TAG) node --test tests/*.test.js

sync-versions: image
	$(PODMAN) run --rm -v $(CURDIR):/app:Z $(IMAGE_NAME):$(IMAGE_TAG) node scripts/build.js --sync-versions $(VERSION)

version: sync-versions

clean:
	rm -rf dist
