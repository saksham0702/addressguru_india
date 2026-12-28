import { Router } from "express";
import { isModuleEnabled, MODULE_REGISTRY } from "../config/modules.js";
import { userRouter } from "../modules/users/user.routes.js";
import { authRouter } from "../modules/auth/auth.routes.js";
import { mediaRouter } from "../modules/media/media.routes.js";
import { categoryRouter } from "../modules/categories/category.routes.js";
import { locationRouter } from "../modules/locations/location.routes.js";
import { featureRouter } from "../modules/features/feature.routes.js";
import { planRouter } from "../modules/plans/plan.routes.js";
import { businessRouter } from "../modules/businesses/business.routes.js";
import { additionalFieldRouter } from "../modules/additional-fields/additional-field.routes.js";
import { propertyRouter } from "../modules/properties/property.routes.js";
import { marketplaceRouter } from "../modules/marketplace/marketplace.routes.js";
import { jobRouter } from "../modules/jobs/job.routes.js";
import { enquiryRouter } from "../modules/enquiries/enquiry.routes.js";
import { claimRouter } from "../modules/claims/claim.routes.js";
import { reviewRouter } from "../modules/reviews/review.routes.js";
import { statRouter } from "../modules/stats/stat.routes.js";
import { roleRouter } from "../modules/roles/roles.routes.js";
import { searchRouter } from "../modules/search/search.routes.js";
import { aiRouter } from "../modules/ai/ai.routes.js";
import { sitemapRouter } from "../modules/sitemap/sitemap.routes.js";
import { adminNotificationRouter } from "../modules/admin-notifications/admin-notification.routes.js";
import { paymentRouter } from "../modules/payments/payment.routes.js";
import { websiteAuditRouter } from "../modules/website-audit/website-audit.routes.js";
import { brokenLinksRouter } from "../modules/broken-links/broken-links.routes.js";
import { blogRouter } from "../modules/blogs/blog.routes.js";
import { logRouter } from "../modules/logs/log.routes.js";
import { seoContentRouter } from "../modules/seo-content/seo-content.routes.js";
import { reportRouter } from "../modules/reports/report.routes.js";
import { contactRouter } from "../modules/contacts/contact.routes.js";
import { bankRouter } from "../modules/banks/bank.routes.js";
import { surlRouter } from "../modules/surls/surl.routes.js";

export const apiRouter = Router();

// Route registration map for supported modules
// Note: Health module is mounted directly in app.ts at /health (before API routes)
const moduleRouters: Record<string, Router> = {
  users: userRouter,
  auth: authRouter,
  media: mediaRouter,
  categories: categoryRouter,
  locations: locationRouter,
  features: featureRouter,
  plans: planRouter,
  businesses: businessRouter,
  additionalFields: additionalFieldRouter,
  properties: propertyRouter,
  marketplace: marketplaceRouter,
  jobs: jobRouter,
  enquiries: enquiryRouter,
  claims: claimRouter,
  reviews: reviewRouter,
  stats: statRouter,
  roles: roleRouter,
  search: searchRouter,
  ai: aiRouter,
  sitemap: sitemapRouter,
  adminNotifications: adminNotificationRouter,
  payments: paymentRouter,
  websiteAudit: websiteAuditRouter,
  brokenLinks: brokenLinksRouter,
  blogs: blogRouter,
  logs: logRouter,
  seoContent: seoContentRouter,
  reports: reportRouter,
  contacts: contactRouter,
  banks: bankRouter,
  surls: surlRouter,
};

// Register routes only for enabled modules
for (const [moduleKey, router] of Object.entries(moduleRouters)) {
  if (isModuleEnabled(moduleKey)) {
    const config = MODULE_REGISTRY[moduleKey];
    if (config) {
      apiRouter.use(config.basePath, router);
    }
  }
}
