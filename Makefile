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
MIGRATION_NAME ?=

.PHONY: help dev dev-web dev-api build lint typecheck format db-generate db-migrate db-migrate-deploy db-push db-reset db-seed db-studio uk in india development staging production prod

help:
	@printf "Daddy's Kitchen make targets\n\n"
	@printf "Usage:\n"
	@printf "  make <command> [market] [stage]\n\n"
	@printf "Markets:\n"
	@printf "  uk\n"
	@printf "  in\n"
	@printf "  india (alias for in)\n\n"
	@printf "Stages:\n"
	@printf "  development\n"
	@printf "  staging\n"
	@printf "  production\n"
	@printf "  dev (alias for development)\n"
	@printf "  prod (alias for production)\n\n"
	@printf "Supported pattern:\n"
	@printf "  Every app/database command below accepts any market and stage combination.\n"
	@printf "  Example: make <command> uk staging\n"
	@printf "  Example: make <command> in production\n"
	@printf "  Example: make <command> india dev\n\n"
	@printf "App commands:\n"
	@printf "  make dev uk\n"
	@printf "  make dev in\n"
	@printf "  make dev-web uk\n"
	@printf "  make dev-api in\n"
	@printf "  make build uk production\n\n"
	@printf "Database commands:\n"
	@printf "  make db-generate uk\n"
	@printf "  make db-generate in\n"
	@printf "  make db-migrate uk\n"
	@printf "  make db-migrate in\n"
	@printf "  make db-migrate-deploy uk\n"
	@printf "  make db-migrate-deploy in\n"
	@printf "  make db-push uk\n"
	@printf "  make db-push in\n"
	@printf "  make db-seed uk\n"
	@printf "  make db-seed in\n"
	@printf "  make db-studio uk\n\n"
	@printf "  make db-studio in\n\n"
	@printf "Quality commands:\n"
	@printf "  make lint\n"
	@printf "  make typecheck\n"
	@printf "  make format\n"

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
	pnpm exec dotenv -e $(BUILD_ENV_FILE) -- sh -c 'NODE_ENV=production pnpm build'

db-generate: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:generate

db-migrate: ensure-env
	@if [ -z "$(MIGRATION_NAME)" ]; then \
	  printf "MIGRATION_NAME is required for non-interactive prisma migrate dev.\n"; \
	  printf "Example: make db-migrate uk MIGRATION_NAME=menu_item_fulfillment_flags\n"; \
	  exit 1; \
	fi
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm --filter @repo/db exec prisma migrate dev --name "$(MIGRATION_NAME)"

db-migrate-deploy: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:migrate:deploy

db-push: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:push

db-reset: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm --filter @repo/db exec prisma migrate reset --force

db-seed: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:seed

db-studio: ensure-env
	pnpm exec dotenv -e $(ENV_FILE) -- pnpm db:studio

lint:
	pnpm lint

typecheck:
	pnpm typecheck

format:
	pnpm format

uk in india development staging production prod:
	@:
