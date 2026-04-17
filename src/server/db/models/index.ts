import type { Sequelize } from "sequelize";

import { initOAuthAccountModel } from "./OAuthAccount";
import { initQuoteRequestModel } from "./QuoteRequest";
import { initRoleModel, Role } from "./Role";
import { initSessionModel } from "./Session";
import { initUserModel, User } from "./User";
import { initUserRoleModel, UserRole } from "./UserRole";
import { OAuthAccount } from "./OAuthAccount";
import { Session } from "./Session";
import { initServiceCategoryModel, ServiceCategory } from "./ServiceCategory";
import { initServiceOfferingModel, ServiceOffering } from "./ServiceOffering";
import { initAddressModel, Address } from "./Address";
import { initBookingModel, Booking } from "./Booking";
import { initBookingEventModel, BookingEvent } from "./BookingEvent";
import { initTechnicianAssignmentModel, TechnicianAssignment } from "./TechnicianAssignment";
import { initPaymentModel, Payment } from "./Payment";
import { initStripeWebhookEventModel } from "./StripeWebhookEvent";
import { initNotificationTemplateModel } from "./NotificationTemplate";
import { initNotificationJobModel, NotificationJob } from "./NotificationJob";
import { initNotificationDeliveryModel, NotificationDelivery } from "./NotificationDelivery";
import { initSiteSettingModel } from "./SiteSetting";
import { FooterColumn, initFooterColumnModel } from "./FooterColumn";
import { FooterLink, initFooterLinkModel } from "./FooterLink";
import { initAdminAuditLogModel } from "./AdminAuditLog";
import { initCmsPageModel } from "./CmsPage";
import { initSiteConfigPointerModel } from "./SiteConfigPointer";
import { initSiteConfigVersionModel } from "./SiteConfigVersion";
import { initSlugReservationModel } from "./SlugReservation";

export function initModels(sequelize: Sequelize) {
  initUserModel(sequelize);
  initRoleModel(sequelize);
  initUserRoleModel(sequelize);
  initOAuthAccountModel(sequelize);
  initSessionModel(sequelize);
  initQuoteRequestModel(sequelize);
  initServiceCategoryModel(sequelize);
  initServiceOfferingModel(sequelize);
  initAddressModel(sequelize);
  initBookingModel(sequelize);
  initBookingEventModel(sequelize);
  initTechnicianAssignmentModel(sequelize);
  initPaymentModel(sequelize);
  initStripeWebhookEventModel(sequelize);
  initNotificationTemplateModel(sequelize);
  initNotificationJobModel(sequelize);
  initNotificationDeliveryModel(sequelize);
  initSiteSettingModel(sequelize);
  initFooterColumnModel(sequelize);
  initFooterLinkModel(sequelize);
  initAdminAuditLogModel(sequelize);
  initCmsPageModel(sequelize);
  initSiteConfigVersionModel(sequelize);
  initSiteConfigPointerModel(sequelize);
  initSlugReservationModel(sequelize);

  User.belongsToMany(Role, { through: UserRole, foreignKey: "userId", as: "roles" });
  Role.belongsToMany(User, { through: UserRole, foreignKey: "roleId", as: "users" });

  OAuthAccount.belongsTo(User, { foreignKey: "userId" });
  Session.belongsTo(User, { foreignKey: "userId" });

  ServiceOffering.belongsTo(ServiceCategory, { foreignKey: "categoryId" });
  Address.belongsTo(User, { foreignKey: "userId" });
  Booking.belongsTo(User, { foreignKey: "userId" });
  Booking.belongsTo(ServiceOffering, { foreignKey: "serviceOfferingId" });
  Booking.belongsTo(Address, { foreignKey: "addressId" });
  BookingEvent.belongsTo(Booking, { foreignKey: "bookingId" });
  TechnicianAssignment.belongsTo(Booking, { foreignKey: "bookingId" });
  TechnicianAssignment.belongsTo(User, { foreignKey: "staffUserId" });

  Payment.belongsTo(Booking, { foreignKey: "bookingId" });
  NotificationDelivery.belongsTo(NotificationJob, { foreignKey: "jobId" });
  FooterLink.belongsTo(FooterColumn, { foreignKey: "footerColumnId" });
}

