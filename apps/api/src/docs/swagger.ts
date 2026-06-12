import path from "node:path";
import { fileURLToPath } from "node:url";

import swaggerJSDoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import {
  Router,
  type Request,
  type Response,
  type Router as ExpressRouter,
} from "express";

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
        description:
          "Development-only Swagger documentation for the Express API.",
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
        { name: "Orders", description: "Customer-facing order endpoints" },
        {
          name: "KDS",
          description: "Kitchen Display System and counter staff endpoints",
        },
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
          StaffRoleAssignmentIdParam: {
            in: "path",
            name: "id",
            required: true,
            description: "Staff role assignment id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          PricingRuleIdParam: {
            in: "path",
            name: "id",
            required: true,
            description: "Pricing rule id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          AdminStaffUserSearchQuery: {
            in: "query",
            name: "search",
            required: false,
            description: "Search users by name or email.",
            schema: {
              type: "string",
              maxLength: 120,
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
              enum: [
                "default",
                "price_asc",
                "price_desc",
                "name_asc",
                "name_desc",
              ],
            },
          },
          KdsStationParam: {
            in: "path",
            name: "station",
            required: true,
            description: "KDS station.",
            schema: {
              type: "string",
              enum: ["kitchen", "counter"],
            },
          },
          KdsViewParam: {
            in: "path",
            name: "view",
            required: true,
            description: "Station view.",
            schema: {
              type: "string",
              enum: [
                "incoming",
                "queue",
                "active",
                "preorders",
                "ready",
                "in-progress",
                "history",
                "completed",
              ],
            },
          },
          KdsOrderIdParam: {
            in: "path",
            name: "orderId",
            required: true,
            description: "Order id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          KdsOrderItemIdParam: {
            in: "path",
            name: "itemId",
            required: true,
            description: "Order item id.",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
          KdsListSearchQuery: {
            in: "query",
            name: "search",
            required: false,
            description: "Search by publicId, customer name, or phone.",
            schema: {
              type: "string",
            },
          },
          KdsListTimingQuery: {
            in: "query",
            name: "timing",
            required: false,
            description: "Comma-separated timing filter.",
            schema: {
              type: "string",
              example: "instant,pre-order",
            },
          },
          KdsListFulfillmentTypeQuery: {
            in: "query",
            name: "fulfillmentType",
            required: false,
            description:
              "Comma-separated fulfillment types. Ignored for counter station.",
            schema: {
              type: "string",
              example: "delivery,pickup",
            },
          },
          KdsListCategoryIdsQuery: {
            in: "query",
            name: "categoryIds",
            required: false,
            description: "Comma-separated category ids.",
            schema: {
              type: "string",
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
              description: {
                type: "string",
                nullable: true,
                example: "Small plates",
              },
              sortOrder: {
                type: "integer",
                minimum: 0,
                maximum: 999,
                example: 1,
              },
              isActive: { type: "boolean", example: true },
            },
          },
          AdminUpdateCategoryInput: {
            type: "object",
            properties: {
              name: { type: "string", example: "Mains" },
              description: {
                type: "string",
                nullable: true,
                example: "Popular dishes",
              },
              sortOrder: {
                type: "integer",
                minimum: 0,
                maximum: 999,
                example: 2,
              },
              isActive: { type: "boolean", example: true },
            },
          },
          AdminCreateMenuItemInput: {
            type: "object",
            required: [
              "kitchenId",
              "categoryId",
              "name",
              "priceMinor",
              "foodType",
            ],
            properties: {
              kitchenId: { type: "string", format: "uuid" },
              categoryId: { type: "string", format: "uuid" },
              name: { type: "string", example: "Chicken Biryani" },
              description: {
                type: "string",
                nullable: true,
                example: "Serves one",
              },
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
          AdminStaffRole: {
            type: "string",
            enum: ["kitchen_staff", "counter_staff", "delivery_staff"],
          },
          AdminStaffUser: {
            type: "object",
            required: ["id", "name", "email", "memberships"],
            properties: {
              id: { type: "string", format: "uuid" },
              name: { type: "string" },
              email: { type: "string", format: "email" },
              memberships: {
                type: "array",
                items: {
                  type: "object",
                  required: [
                    "id",
                    "outletId",
                    "outletCode",
                    "outletName",
                    "role",
                    "isActive",
                  ],
                  properties: {
                    id: { type: "string", format: "uuid" },
                    outletId: {
                      type: "string",
                      format: "uuid",
                      nullable: true,
                    },
                    outletCode: { type: "string", nullable: true },
                    outletName: { type: "string", nullable: true },
                    role: {
                      type: "string",
                      enum: [
                        "super_admin",
                        "owner",
                        "outlet_admin",
                        "kitchen_staff",
                        "counter_staff",
                        "delivery_staff",
                        "reports_viewer",
                      ],
                    },
                    isActive: { type: "boolean" },
                  },
                },
              },
            },
          },
          AdminStaffUserListResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                type: "array",
                items: { $ref: "#/components/schemas/AdminStaffUser" },
              },
            },
          },
          AdminStaffRoleAssignment: {
            type: "object",
            required: [
              "id",
              "userId",
              "userName",
              "userEmail",
              "outletId",
              "outletCode",
              "outletName",
              "role",
              "isActive",
              "createdAt",
              "updatedAt",
            ],
            properties: {
              id: { type: "string", format: "uuid" },
              userId: { type: "string", format: "uuid" },
              userName: { type: "string" },
              userEmail: { type: "string", format: "email" },
              outletId: { type: "string", format: "uuid" },
              outletCode: { type: "string" },
              outletName: { type: "string" },
              role: { $ref: "#/components/schemas/AdminStaffRole" },
              isActive: { type: "boolean" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
            },
          },
          AdminStaffRoleAssignmentResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: { $ref: "#/components/schemas/AdminStaffRoleAssignment" },
            },
          },
          AdminStaffRoleAssignmentListResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                type: "array",
                items: {
                  $ref: "#/components/schemas/AdminStaffRoleAssignment",
                },
              },
            },
          },
          AdminCreateStaffRoleAssignmentInput: {
            type: "object",
            required: ["userId", "role"],
            properties: {
              userId: { type: "string", format: "uuid" },
              outletId: { type: "string", format: "uuid" },
              role: { $ref: "#/components/schemas/AdminStaffRole" },
            },
          },
          AdminUpdateStaffRoleAssignmentInput: {
            type: "object",
            properties: {
              role: { $ref: "#/components/schemas/AdminStaffRole" },
              isActive: { type: "boolean" },
            },
          },
          AdminPricingRule: {
            type: "object",
            required: [
              "id",
              "market",
              "code",
              "name",
              "kind",
              "calculationType",
              "rateBps",
              "amountMinor",
              "currencyCode",
              "appliesTo",
              "isTaxable",
              "isCustomerOptional",
              "isActive",
              "effectiveFrom",
              "effectiveTo",
              "metadata",
              "createdAt",
              "updatedAt",
            ],
            properties: {
              id: { type: "string", format: "uuid" },
              market: { type: "string", enum: ["UK", "IN"] },
              code: { type: "string", example: "IN_CGST_FOOD" },
              name: { type: "string", example: "CGST 2.5%" },
              kind: {
                type: "string",
                enum: ["tax", "fee", "donation", "discount"],
              },
              calculationType: {
                type: "string",
                enum: ["percentage", "fixed"],
              },
              rateBps: { type: "integer", nullable: true, example: 250 },
              amountMinor: { type: "integer", nullable: true, example: 500 },
              currencyCode: { type: "string", example: "INR" },
              appliesTo: {
                type: "string",
                enum: ["items_after_discount", "delivery_fee"],
              },
              isTaxable: { type: "boolean" },
              isCustomerOptional: { type: "boolean" },
              isActive: { type: "boolean" },
              effectiveFrom: { type: "string", format: "date-time" },
              effectiveTo: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              metadata: {
                type: "object",
                nullable: true,
                properties: {
                  donation: {
                    type: "object",
                    properties: {
                      allowedAmountsMinor: {
                        type: "array",
                        items: { type: "integer" },
                        example: [500, 1000, 2000],
                      },
                    },
                  },
                },
              },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
            },
          },
          AdminPricingRuleResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: { $ref: "#/components/schemas/AdminPricingRule" },
            },
          },
          AdminPricingRuleListResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                type: "array",
                items: { $ref: "#/components/schemas/AdminPricingRule" },
              },
            },
          },
          AdminCreatePricingRuleInput: {
            type: "object",
            required: [
              "code",
              "name",
              "kind",
              "calculationType",
              "currencyCode",
              "appliesTo",
            ],
            properties: {
              code: { type: "string", example: "IN_CGST_FOOD" },
              name: { type: "string", example: "CGST 2.5%" },
              kind: {
                type: "string",
                enum: ["tax", "fee", "donation", "discount"],
              },
              calculationType: {
                type: "string",
                enum: ["percentage", "fixed"],
              },
              rateBps: {
                type: "integer",
                minimum: 0,
                maximum: 5000,
                nullable: true,
              },
              amountMinor: { type: "integer", minimum: 0, nullable: true },
              currencyCode: { type: "string", example: "INR" },
              appliesTo: {
                type: "string",
                enum: ["items_after_discount", "delivery_fee"],
              },
              isTaxable: { type: "boolean" },
              isCustomerOptional: { type: "boolean" },
              isActive: { type: "boolean" },
              effectiveFrom: { type: "string", format: "date-time" },
              effectiveTo: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              metadata: {
                type: "object",
                nullable: true,
                properties: {
                  donation: {
                    type: "object",
                    properties: {
                      allowedAmountsMinor: {
                        type: "array",
                        items: { type: "integer", minimum: 1 },
                      },
                    },
                  },
                },
              },
            },
          },
          AdminUpdatePricingRuleInput: {
            type: "object",
            properties: {
              code: { type: "string" },
              name: { type: "string" },
              kind: {
                type: "string",
                enum: ["tax", "fee", "donation", "discount"],
              },
              calculationType: {
                type: "string",
                enum: ["percentage", "fixed"],
              },
              rateBps: { type: "integer", nullable: true },
              amountMinor: { type: "integer", nullable: true },
              currencyCode: { type: "string" },
              appliesTo: {
                type: "string",
                enum: ["items_after_discount", "delivery_fee"],
              },
              isTaxable: { type: "boolean" },
              isCustomerOptional: { type: "boolean" },
              isActive: { type: "boolean" },
              effectiveFrom: { type: "string", format: "date-time" },
              effectiveTo: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              metadata: { type: "object", nullable: true },
            },
          },
          HealthDependency: {
            type: "object",
            required: ["name", "required", "status", "checkedAt", "message"],
            properties: {
              name: {
                type: "string",
                enum: ["database", "mediaStorage", "cloudFrontSigning"],
                example: "database",
              },
              required: {
                type: "boolean",
                example: true,
              },
              status: {
                type: "string",
                enum: ["unknown", "ready", "failed", "unconfigured"],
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
          KdsOutletDto: {
            type: "object",
            required: ["id", "code", "name"],
            properties: {
              id: { type: "string", format: "uuid" },
              code: { type: "string", example: "LON-01" },
              name: { type: "string", example: "London Outlet" },
            },
          },
          KdsOrderItemDto: {
            type: "object",
            required: ["id", "quantity", "name", "status"],
            properties: {
              id: { type: "string", format: "uuid" },
              menuItemId: { type: "string", format: "uuid", nullable: true },
              quantity: { type: "integer", minimum: 1 },
              name: { type: "string" },
              note: { type: "string", nullable: true },
              category: {
                type: "object",
                nullable: true,
                properties: {
                  id: { type: "string", nullable: true },
                  name: { type: "string", nullable: true },
                },
              },
              kitchen: {
                type: "object",
                nullable: true,
                properties: {
                  id: { type: "string", format: "uuid" },
                  name: { type: "string" },
                },
              },
              status: {
                type: "string",
                enum: [
                  "pending",
                  "preparing",
                  "ready",
                  "dispatched",
                  "cancelled",
                ],
              },
              preparedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              readyAt: { type: "string", format: "date-time", nullable: true },
              dispatchedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
            },
          },
          KdsPaymentSummaryDto: {
            type: "object",
            required: [
              "paidMinor",
              "balanceDueMinor",
              "totalMinor",
              "paidInFull",
            ],
            properties: {
              paidMinor: { type: "integer", minimum: 0 },
              balanceDueMinor: { type: "integer", minimum: 0 },
              totalMinor: { type: "integer", minimum: 0 },
              paidInFull: { type: "boolean" },
            },
          },
          KdsDeliveryAssignmentDto: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string", format: "uuid" },
              partnerUserId: { type: "string", format: "uuid", nullable: true },
              status: {
                type: "string",
                enum: [
                  "pending",
                  "assigned",
                  "accepted",
                  "picked_up",
                  "en_route",
                  "delivered",
                  "failed",
                  "cancelled",
                ],
              },
              notes: { type: "string", nullable: true },
              assignedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              acceptedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              pickedUpAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              deliveredAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              failedAt: { type: "string", format: "date-time", nullable: true },
            },
          },
          KdsPreOrderDto: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string", format: "uuid" },
              mode: { type: "string", example: "advance" },
              fulfillmentDate: { type: "string", format: "date-time" },
              advanceDueMinor: { type: "integer", minimum: 0 },
              amendmentCutoffAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              reconfirmedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              cancelledAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
            },
          },
          KdsStatusLogDto: {
            type: "object",
            required: ["id", "status", "createdAt"],
            properties: {
              id: { type: "string", format: "uuid" },
              status: {
                type: "string",
                enum: [
                  "placed",
                  "confirmed",
                  "amended",
                  "preparing",
                  "ready",
                  "dispatched",
                  "delivered",
                  "collected",
                  "completed",
                  "cancelled",
                  "refunded",
                ],
              },
              note: { type: "string", nullable: true },
              metadata: { nullable: true },
              createdAt: { type: "string", format: "date-time" },
            },
          },
          KdsPaymentDto: {
            type: "object",
            required: [
              "id",
              "type",
              "status",
              "gateway",
              "amountMinor",
              "currencyCode",
              "createdAt",
            ],
            properties: {
              id: { type: "string", format: "uuid" },
              type: { type: "string", example: "remaining" },
              status: { type: "string", example: "completed" },
              gateway: { type: "string", example: "cash" },
              amountMinor: { type: "integer", minimum: 0 },
              currencyCode: { type: "string", example: "GBP" },
              paidAt: { type: "string", format: "date-time", nullable: true },
              createdAt: { type: "string", format: "date-time" },
            },
          },
          KdsOrderCardDto: {
            type: "object",
            required: [
              "id",
              "publicId",
              "displayReference",
              "status",
              "timing",
              "fulfillmentType",
              "channelLabel",
              "customerName",
              "placedAt",
              "paidMinor",
              "balanceDueMinor",
              "totalMinor",
              "currencyCode",
              "payment",
              "items",
            ],
            properties: {
              id: { type: "string", format: "uuid" },
              publicId: { type: "string" },
              displayReference: { type: "string", example: "#A1B2C3" },
              status: {
                type: "string",
                enum: [
                  "placed",
                  "confirmed",
                  "amended",
                  "preparing",
                  "ready",
                  "dispatched",
                  "delivered",
                  "collected",
                  "completed",
                  "cancelled",
                  "refunded",
                ],
              },
              timing: { type: "string", enum: ["instant", "pre-order"] },
              preorderState: {
                type: "string",
                nullable: true,
                enum: [
                  "scheduled",
                  "due_soon",
                  "active",
                  "ready",
                  "completed",
                  "cancelled",
                ],
              },
              fulfillmentType: { type: "string", enum: ["delivery", "pickup"] },
              channelLabel: { type: "string" },
              customerName: { type: "string" },
              customerPhone: { type: "string", nullable: true },
              scheduledFor: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              placedAt: { type: "string", format: "date-time" },
              confirmedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              readyAt: { type: "string", format: "date-time", nullable: true },
              completedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              paidMinor: { type: "integer", minimum: 0 },
              balanceDueMinor: { type: "integer", minimum: 0 },
              totalMinor: { type: "integer", minimum: 0 },
              currencyCode: { type: "string", example: "GBP" },
              payment: { $ref: "#/components/schemas/KdsPaymentSummaryDto" },
              items: {
                type: "array",
                items: { $ref: "#/components/schemas/KdsOrderItemDto" },
              },
              deliveryAssignment: {
                $ref: "#/components/schemas/KdsDeliveryAssignmentDto",
              },
            },
          },
          KdsOrderDetailDto: {
            allOf: [
              { $ref: "#/components/schemas/KdsOrderCardDto" },
              {
                type: "object",
                required: ["outlet", "customer", "payments", "statusLogs"],
                properties: {
                  outlet: { $ref: "#/components/schemas/KdsOutletDto" },
                  customer: {
                    type: "object",
                    required: ["name"],
                    properties: {
                      name: { type: "string" },
                      email: { type: "string", nullable: true },
                      phone: { type: "string", nullable: true },
                      note: { type: "string", nullable: true },
                    },
                  },
                  deliveryAddress: {
                    type: "object",
                    nullable: true,
                    properties: {
                      line1: { type: "string", nullable: true },
                      line2: { type: "string", nullable: true },
                      city: { type: "string", nullable: true },
                      postalCode: { type: "string", nullable: true },
                      instructions: { type: "string", nullable: true },
                    },
                  },
                  payments: {
                    type: "array",
                    items: { $ref: "#/components/schemas/KdsPaymentDto" },
                  },
                  statusLogs: {
                    type: "array",
                    items: { $ref: "#/components/schemas/KdsStatusLogDto" },
                  },
                  preOrder: { $ref: "#/components/schemas/KdsPreOrderDto" },
                },
              },
            ],
          },
          KdsOrderListDto: {
            type: "object",
            required: [
              "outlet",
              "station",
              "view",
              "generatedAt",
              "summary",
              "orders",
            ],
            properties: {
              outlet: { $ref: "#/components/schemas/KdsOutletDto" },
              station: { type: "string", enum: ["kitchen", "counter"] },
              view: { type: "string" },
              generatedAt: { type: "string", format: "date-time" },
              summary: {
                type: "object",
                required: ["total"],
                properties: {
                  total: { type: "integer", minimum: 0 },
                  incoming: { type: "integer", minimum: 0 },
                  queue: { type: "integer", minimum: 0 },
                  active: { type: "integer", minimum: 0 },
                  ready: { type: "integer", minimum: 0 },
                  preordersToday: { type: "integer", minimum: 0 },
                  balanceDueMinor: { type: "integer", minimum: 0 },
                },
              },
              preorderPlanning: {
                type: "object",
                properties: {
                  totalPreorderCount: { type: "integer", minimum: 0 },
                  totalItemQuantity: { type: "integer", minimum: 0 },
                  brandBreakdown: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        brandId: { type: "string" },
                        brandName: { type: "string" },
                        orderCount: { type: "integer", minimum: 0 },
                        itemQuantity: { type: "integer", minimum: 0 },
                      },
                    },
                  },
                  productQuantities: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        menuItemId: { type: "string", nullable: true },
                        name: { type: "string" },
                        brandName: { type: "string" },
                        quantity: { type: "integer", minimum: 0 },
                      },
                    },
                  },
                  fulfillmentSchedule: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        scheduledFor: {
                          type: "string",
                          format: "date-time",
                          nullable: true,
                        },
                        orderCount: { type: "integer", minimum: 0 },
                        itemQuantity: { type: "integer", minimum: 0 },
                      },
                    },
                  },
                },
              },
              orders: {
                type: "array",
                items: { $ref: "#/components/schemas/KdsOrderCardDto" },
              },
            },
          },
          KdsOrderListResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: { $ref: "#/components/schemas/KdsOrderListDto" },
            },
          },
          KdsOrderDetailResponse: {
            type: "object",
            required: ["data"],
            properties: {
              data: { $ref: "#/components/schemas/KdsOrderDetailDto" },
            },
          },
          KdsOrderAcceptRequest: {
            type: "object",
            properties: {
              note: { type: "string", maxLength: 500 },
              station: { type: "string", enum: ["kitchen", "counter"] },
            },
          },
          KdsOrderCancelRequest: {
            type: "object",
            required: ["reason"],
            properties: {
              reason: { type: "string", minLength: 1, maxLength: 500 },
              station: { type: "string", enum: ["kitchen", "counter"] },
            },
          },
          KdsOrderStatusRequest: {
            type: "object",
            required: ["status"],
            properties: {
              status: {
                type: "string",
                enum: [
                  "preparing",
                  "ready",
                  "dispatched",
                  "delivered",
                  "collected",
                  "completed",
                ],
              },
              note: { type: "string", maxLength: 500 },
              station: { type: "string", enum: ["kitchen", "counter"] },
            },
          },
          KdsOrderItemStatusRequest: {
            type: "object",
            required: ["status"],
            properties: {
              status: {
                type: "string",
                enum: ["preparing", "ready", "cancelled"],
              },
              note: { type: "string", maxLength: 500 },
            },
          },
          KdsCollectBalanceRequest: {
            type: "object",
            required: ["amountMinor", "method"],
            properties: {
              amountMinor: { type: "integer", minimum: 1 },
              method: {
                type: "string",
                enum: ["cash", "card", "upi", "pay_at_pickup"],
              },
              reference: { type: "string", maxLength: 160 },
              note: { type: "string", maxLength: 500 },
            },
          },
          KdsHandoverRequest: {
            type: "object",
            properties: {
              note: { type: "string", maxLength: 500 },
            },
          },
          KdsDeliveryAssignmentRequest: {
            type: "object",
            properties: {
              partnerUserId: { type: "string", format: "uuid", nullable: true },
              status: {
                type: "string",
                enum: [
                  "pending",
                  "assigned",
                  "accepted",
                  "picked_up",
                  "en_route",
                  "delivered",
                  "failed",
                  "cancelled",
                ],
              },
              notes: { type: "string", maxLength: 500, nullable: true },
            },
          },
          KdsDeliveryStatusRequest: {
            type: "object",
            required: ["status"],
            properties: {
              status: {
                type: "string",
                enum: [
                  "pending",
                  "assigned",
                  "accepted",
                  "picked_up",
                  "en_route",
                  "delivered",
                  "failed",
                  "cancelled",
                  "completed",
                ],
              },
              note: { type: "string", maxLength: 500 },
            },
          },
        },
      },
    },
    apis: [path.resolve(currentDirectoryPath, "../modules/**/*.routes.ts")],
  });
}
