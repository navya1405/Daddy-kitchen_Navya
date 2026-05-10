import path from "node:path";
import { fileURLToPath } from "node:url";

import swaggerJSDoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import { Router, type Request, type Response, type Router as ExpressRouter } from "express";

import type { ApiConfig } from "@/config/api-config.js";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);

export function createSwaggerRouter(config: ApiConfig): ExpressRouter {
  const swaggerRouter = Router();
  const openApiSpec = createOpenApiSpec(config);

  swaggerRouter.get("/openapi.json", (_req: Request, res: Response) => {
    res.json(openApiSpec);
  });

  swaggerRouter.use(
    "/docs",
    swaggerUi.serveFiles(openApiSpec),
    swaggerUi.setup(openApiSpec, {
      explorer: true,
      swaggerOptions: {
        persistAuthorization: true,
        withCredentials: true,
      },
    }),
  );

  return swaggerRouter;
}

function createOpenApiSpec(config: ApiConfig) {
  return swaggerJSDoc({
    failOnErrors: true,
    definition: {
      openapi: "3.0.3",
      info: {
        title: `${config.appName} API`,
        version: "1.0.0",
        description: "Development-only Swagger documentation for the Express API.",
      },
      servers: [
        {
          url: config.apiBasePath,
          description: "Current API base path",
        },
      ],
      tags: [
        { name: "Health", description: "Operational health endpoints" },
        { name: "Account", description: "Signed-in account endpoints" },
        { name: "Admin", description: "Admin utility endpoints" },
        { name: "Admin Banners", description: "Admin banner endpoints" },
        { name: "Admin Catalog", description: "Admin catalog endpoints" },
        { name: "Admin Media", description: "Admin media endpoints" },
        { name: "Catalog", description: "Public catalog endpoints" },
        { name: "Metadata", description: "Public outlet metadata endpoints" },
        { name: "Superadmin", description: "Superadmin endpoints" },
        { name: "Example", description: "Example endpoints" },
      ],
      components: {
        securitySchemes: {
          BrowserSession: {
            type: "apiKey",
            in: "header",
            name: "Cookie",
            description:
              "Protected routes use browser session cookies. When Swagger UI runs on same origin, signed-in browser cookies are reused automatically.",
          },
        },
        parameters: {
          MarketHeader: {
            in: "header",
            name: "x-dk-market",
            required: false,
            description: "Market override for request context.",
            schema: {
              type: "string",
              enum: ["UK", "IN"],
            },
          },
          RequestIdHeader: {
            in: "header",
            name: "x-request-id",
            required: false,
            description: "Optional request id echoed in response.",
            schema: {
              type: "string",
            },
          },
          OutletCodeParam: {
            in: "path",
            name: "outletCode",
            required: true,
            description: "Outlet code.",
            schema: {
              type: "string",
              example: "LON-01",
            },
          },
          KitchenIdParam: {
            in: "path",
            name: "kitchenId",
            required: true,
            description: "Kitchen id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          CategoryIdParam: {
            in: "path",
            name: "categoryId",
            required: true,
            description: "Category id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          MenuItemIdParam: {
            in: "path",
            name: "id",
            required: true,
            description: "Menu item id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          KitchenResourceIdParam: {
            in: "path",
            name: "id",
            required: true,
            description: "Kitchen id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          MediaAssetIdParam: {
            in: "path",
            name: "id",
            required: true,
            description: "Media asset id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          BannerIdParam: {
            in: "path",
            name: "id",
            required: true,
            description: "Banner id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          OutletIdParam: {
            in: "path",
            name: "id",
            required: true,
            description: "Outlet id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          SlugParam: {
            in: "path",
            name: "slug",
            required: true,
            description: "Menu item slug.",
            schema: {
              type: "string",
              example: "chicken-biryani",
            },
          },
          MediaKeyQuery: {
            in: "query",
            name: "key",
            required: true,
            description: "Storage object key.",
            schema: {
              type: "string",
            },
          },
          OrderTimingQuery: {
            in: "query",
            name: "orderTiming",
            required: true,
            description: "Catalog timing mode.",
            schema: {
              type: "string",
              enum: ["instant", "pre_order"],
            },
          },
          FulfillmentTypeQuery: {
            in: "query",
            name: "fulfillmentType",
            required: false,
            description: "Required when orderTiming is instant.",
            schema: {
              type: "string",
              enum: ["delivery", "pickup", "walk_in"],
            },
          },
          CatalogDateQuery: {
            in: "query",
            name: "date",
            required: false,
            description: "Pre-order date in YYYY-MM-DD format.",
            schema: {
              type: "string",
              example: "2026-05-04",
            },
          },
          AdminMenuKitchenIdQuery: {
            in: "query",
            name: "kitchenId",
            required: false,
            description: "Filter by kitchen id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          SearchQuery: {
            in: "query",
            name: "search",
            required: false,
            description: "Search text.",
            schema: {
              type: "string",
            },
          },
          AdminMenuStatusQuery: {
            in: "query",
            name: "status",
            required: false,
            description: "Menu item status filter.",
            schema: {
              type: "string",
              enum: ["all", "active", "inactive", "pre_order_only"],
            },
          },
          PublicKitchenIdQuery: {
            in: "query",
            name: "kitchenId",
            required: false,
            description: "Filter by kitchen id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          PublicCategoryIdQuery: {
            in: "query",
            name: "categoryId",
            required: false,
            description: "Filter by category id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          FoodTypeQuery: {
            in: "query",
            name: "foodType",
            required: false,
            description: "Food type filter.",
            schema: {
              type: "string",
              enum: ["veg", "contains_egg", "non_veg"],
            },
          },
          DietaryTagQuery: {
            in: "query",
            name: "dietaryTag",
            required: false,
            description: "Dietary tag filter.",
            schema: {
              type: "string",
            },
          },
          PublicMenuSortQuery: {
            in: "query",
            name: "sort",
            required: false,
            description: "Sort order.",
            schema: {
              type: "string",
              enum: ["default", "price_asc", "price_desc", "name_asc", "name_desc"],
            },
          },
        },
        schemas: {
          ExampleHelloResponse: {
            type: "object",
            required: ["message"],
            properties: {
              message: {
                type: "string",
                example: "Hello there ",
              },
            },
          },
          SuccessFlagResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                type: "object",
                required: ["success"],
                properties: {
                  success: {
                    type: "boolean",
                    enum: [true],
                  },
                },
              },
            },
          },
          AdminUpdateKitchenStatusInput: {
            type: "object",
            required: ["status"],
            properties: {
              status: {
                type: "string",
                enum: ["open", "closed", "pre_order_only"],
              },
            },
          },
          AdminCreateCategoryInput: {
            type: "object",
            required: ["name"],
            properties: {
              name: { type: "string", example: "Starters" },
              description: { type: "string", nullable: true, example: "Small plates" },
              sortOrder: { type: "integer", minimum: 0, maximum: 999, example: 1 },
              isActive: { type: "boolean", example: true },
            },
          },
          AdminUpdateCategoryInput: {
            type: "object",
            properties: {
              name: { type: "string", example: "Mains" },
              description: { type: "string", nullable: true, example: "Popular dishes" },
              sortOrder: { type: "integer", minimum: 0, maximum: 999, example: 2 },
              isActive: { type: "boolean", example: true },
            },
          },
          AdminCreateMenuItemInput: {
            type: "object",
            required: ["kitchenId", "categoryId", "name", "priceMinor", "foodType"],
            properties: {
              kitchenId: { type: "string", format: "uuid" },
              categoryId: { type: "string", format: "uuid" },
              name: { type: "string", example: "Chicken Biryani" },
              description: { type: "string", nullable: true, example: "Serves one" },
              imageUrl: { type: "string", format: "uri", nullable: true },
              priceMinor: { type: "integer", minimum: 0, example: 1299 },
              foodType: {
                type: "string",
                enum: ["veg", "contains_egg", "non_veg"],
              },
              allergens: { type: "array", items: { type: "string" } },
              dietaryTags: { type: "array", items: { type: "string" } },
              isActive: { type: "boolean", example: true },
            },
          },
          AdminUpdateMenuItemInput: {
            type: "object",
            properties: {
              categoryId: { type: "string", format: "uuid" },
              name: { type: "string", example: "Paneer Biryani" },
              description: { type: "string", nullable: true },
              imageUrl: { type: "string", format: "uri", nullable: true },
              priceMinor: { type: "integer", minimum: 0, example: 1099 },
              foodType: {
                type: "string",
                enum: ["veg", "contains_egg", "non_veg"],
              },
              allergens: { type: "array", items: { type: "string" } },
              dietaryTags: { type: "array", items: { type: "string" } },
              isActive: { type: "boolean", example: true },
            },
          },
          AdminUpdateMenuItemPriceInput: {
            type: "object",
            required: ["priceMinor"],
            properties: {
              priceMinor: { type: "integer", minimum: 0, example: 1399 },
            },
          },
          AdminUpdateMenuItemStatusInput: {
            type: "object",
            required: ["isActive"],
            properties: {
              isActive: { type: "boolean", example: true },
            },
          },
          AdminCreateBannerInput: {
            type: "object",
            required: ["imageUrl"],
            properties: {
              imageUrl: { type: "string", format: "uri" },
              mobileImageUrl: { type: "string", format: "uri", nullable: true },
              linkUrl: { type: "string", format: "uri", nullable: true },
              displayOrder: {
                type: "integer",
                minimum: 0,
                maximum: 9999,
                example: 10,
              },
              isActive: { type: "boolean", example: true },
            },
          },
          AdminUpdateBannerInput: {
            type: "object",
            properties: {
              imageUrl: { type: "string", format: "uri" },
              mobileImageUrl: { type: "string", format: "uri", nullable: true },
              linkUrl: { type: "string", format: "uri", nullable: true },
              displayOrder: {
                type: "integer",
                minimum: 0,
                maximum: 9999,
                example: 10,
              },
              isActive: { type: "boolean", example: true },
            },
          },
          PresignedUploadRequest: {
            type: "object",
            required: ["fileName", "mimeType", "target"],
            properties: {
              fileName: { type: "string", example: "dish.jpg" },
              mimeType: { type: "string", example: "image/jpeg" },
              target: {
                type: "string",
                enum: [
                  "menu_item_image",
                  "brand_logo",
                  "banner",
                  "banner_mobile",
                  "review_photo",
                  "export",
                  "invoice",
                  "audit_export",
                ],
              },
              entityId: { type: "string", format: "uuid", nullable: true },
            },
          },
          ConfirmUploadRequest: {
            type: "object",
            required: ["objectKey"],
            properties: {
              objectKey: { type: "string" },
            },
          },
          PresignedUploadResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                type: "object",
                required: [
                  "uploadUrl",
                  "objectKey",
                  "cdnUrl",
                  "expiresInSeconds",
                  "maxSizeBytes",
                ],
                properties: {
                  uploadUrl: { type: "string", format: "uri" },
                  objectKey: { type: "string" },
                  cdnUrl: { type: "string", format: "uri" },
                  expiresInSeconds: { type: "integer", example: 300 },
                  maxSizeBytes: { type: "integer", example: 5242880 },
                },
              },
            },
          },
          MediaDownloadResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                type: "object",
                required: ["downloadUrl", "expiresInSeconds"],
                properties: {
                  downloadUrl: { type: "string", format: "uri" },
                  expiresInSeconds: { type: "integer", example: 60 },
                },
              },
            },
          },
          AdminCreateOutletInput: {
            type: "object",
            required: ["code", "name", "isActive"],
            properties: {
              code: { type: "string", example: "LON-01" },
              name: { type: "string", example: "London Outlet" },
              city: { type: "string", nullable: true },
              address: { type: "string", nullable: true },
              postalCode: { type: "string", nullable: true },
              phone: { type: "string", nullable: true },
              email: { type: "string", format: "email", nullable: true },
              timezone: { type: "string", nullable: true },
              latitude: { type: "number", nullable: true },
              longitude: { type: "number", nullable: true },
              defaultDeliveryRadiusKm: { type: "number", nullable: true },
              operatingHours: { nullable: true },
              isActive: { type: "boolean", example: true },
            },
          },
          AdminUpdateOutletInput: {
            type: "object",
            properties: {
              code: { type: "string", example: "LON-01" },
              name: { type: "string", example: "London Outlet" },
              city: { type: "string", nullable: true },
              address: { type: "string", nullable: true },
              postalCode: { type: "string", nullable: true },
              phone: { type: "string", nullable: true },
              email: { type: "string", format: "email", nullable: true },
              timezone: { type: "string", nullable: true },
              latitude: { type: "number", nullable: true },
              longitude: { type: "number", nullable: true },
              defaultDeliveryRadiusKm: { type: "number", nullable: true },
              operatingHours: { nullable: true },
              isActive: { type: "boolean", example: true },
            },
          },
          AdminGrantOutletAccessInput: {
            type: "object",
            required: ["userId", "role"],
            properties: {
              userId: { type: "string", format: "uuid" },
              role: { type: "string", enum: ["outlet_admin"] },
            },
          },
          HealthDependency: {
            type: "object",
            required: ["name", "required", "status", "checkedAt", "message"],
            properties: {
              name: {
                type: "string",
                example: "database",
              },
              required: {
                type: "boolean",
                example: true,
              },
              status: {
                type: "string",
                enum: ["unknown", "ready", "failed"],
                example: "ready",
              },
              checkedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
                example: "2026-04-16T00:00:00.000Z",
              },
              message: {
                type: "string",
                nullable: true,
                example: null,
              },
            },
          },
          LivenessData: {
            type: "object",
            required: ["status"],
            properties: {
              status: {
                type: "string",
                enum: ["ok"],
                example: "ok",
              },
            },
          },
          ReadinessData: {
            type: "object",
            required: ["status", "ready", "dependencies"],
            properties: {
              status: {
                type: "string",
                enum: ["ok", "degraded"],
                example: "ok",
              },
              ready: {
                type: "boolean",
                example: true,
              },
              dependencies: {
                type: "array",
                items: {
                  $ref: "#/components/schemas/HealthDependency",
                },
              },
            },
          },
          HealthData: {
            type: "object",
            required: [
              "app",
              "stage",
              "market",
              "requestId",
              "uptimeSeconds",
              "timestamp",
              "stopping",
              "dependencies",
            ],
            properties: {
              app: {
                type: "string",
                example: "daddys-kitchen-api",
              },
              stage: {
                type: "string",
                example: "development",
              },
              market: {
                type: "string",
                enum: ["UK", "IN"],
                example: "IN",
              },
              requestId: {
                type: "string",
                example: "req-health-123",
              },
              uptimeSeconds: {
                type: "number",
                example: 123.45,
              },
              timestamp: {
                type: "string",
                format: "date-time",
                example: "2026-04-16T00:00:00.000Z",
              },
              stopping: {
                type: "boolean",
                example: false,
              },
              dependencies: {
                type: "array",
                items: {
                  $ref: "#/components/schemas/HealthDependency",
                },
              },
            },
          },
          LivenessResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                $ref: "#/components/schemas/LivenessData",
              },
            },
          },
          ReadinessResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                $ref: "#/components/schemas/ReadinessData",
              },
            },
          },
          HealthResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                $ref: "#/components/schemas/HealthData",
              },
            },
          },
        },
      },
    },
    apis: [path.resolve(currentDirectoryPath, "../modules/**/*.routes.ts")],
  });
}
