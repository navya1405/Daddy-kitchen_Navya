SHELL := /bin/bash

VALID_MARKETS := uk in india
VALID_STAGES := development staging production dev prod

MARKET_INPUT := $(firstword $(filter $(VALID_MARKETS),$(MAKECMDGOALS)))
STAGE_INPUT := $(firstword $(filter $(VALID_STAGES),$(MAKECMDGOALS)))

MARKET := $(if $(MARKET_INPUT),$(MARKET_INPUT),uk)
STAGE := $(if $(STAGE_INPUT),$(STAGE_INPUT),development)

ifeq ($(MARKET),india)
MARKET := in
endif

ifeq ($(STAGE),dev)
STAGE := development
endif

ifeq ($(STAGE),prod)
STAGE := production
endif

ENV_FILE := env/.env.$(STAGE).$(MARKET)
BUILD_STAGE := $(if $(STAGE_INPUT),$(STAGE),production)
BUILD_ENV_FILE := env/.env.$(BUILD_STAGE).$(MARKET)

.PHONY: dev dev-web dev-api build lint typecheck db-generate db-migrate db-migrate-deploy db-push db-seed db-studio phase7-db-verify phase7-host-check help uk in india development staging production prod

help:
	@printf "Available commands:\n"
	@printf "  make dev uk\n"
	@printf "  make dev in\n"
	@printf "  make dev-web uk\n"
	@printf "  make dev-api in\n"
	@printf "  make db-generate uk\n"
	@printf "  make db-migrate-deploy uk\n"
	@printf "  make db-push uk\n"
	@printf "  make phase7-db-verify uk\n"
	@printf "  make phase7-host-check\n"
	@printf "  make lint\n"
	@printf "  make typecheck\n"

ensure-env:
	@if [ ! -f "$(ENV_FILE)" ]; then \
	  printf "Missing %s\n" "$(ENV_FILE)"; \
	  printf "Copy an example from env/ and fill in real values first.\n"; \
	  exit 1; \
	fi

dev: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm dev

dev-web: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm dev:web

dev-api: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm dev:api

build:
	@if [ ! -f "$(BUILD_ENV_FILE)" ]; then \
	  printf "Missing %s\n" "$(BUILD_ENV_FILE)"; \
	  printf "Copy an example from env/ and fill in real values first.\n"; \
	  exit 1; \
	fi
	pnpm exec dotenv -e $(BUILD_ENV_FILE) -- pnpm build

db-generate: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:generate

db-migrate: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:migrate

db-migrate-deploy: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:migrate:deploy

db-push: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:push

db-seed: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:seed

db-studio: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:studio

phase7-db-verify: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:generate
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:migrate:deploy
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:seed

phase7-host-check:
	pnpm exec dotenv -e env/.env.development.uk -- pnpm phase7:host-check

lint:
	pnpm lint

typecheck:
	pnpm typecheck

uk in india development staging production prod:
	@:
