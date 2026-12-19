import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const bookings = sqliteTable("bookings", {
 id: text("id").primaryKey(), owner: text("owner").notNull(), expert: text("expert").notNull(), tier: text("tier").notNull(),
 occasion: text("occasion").notNull(), area: text("area").notNull(), language: text("language").notNull(),
 start: text("start").notNull(), end: text("end").notNull(), duration: integer("duration").notNull(),
 price: integer("price").notNull(), tasks: text("tasks").notNull(), meeting: text("meeting").notNull(),
 status: text("status").notNull(), rating: integer("rating"), created: text("created").notNull(),
}, (t)=>[index("booking_owner_idx").on(t.owner),index("booking_schedule_idx").on(t.owner,t.expert,t.start,t.end)]);

export const partners = sqliteTable("alongside_partners",{
 id:text("id").primaryKey(), email:text("email").notNull(), name:text("name").notNull(),
 gender:text("gender").notNull().default("Prefer not to say"),
 areas:text("areas").notNull(), categories:text("categories").notNull(), languages:text("languages").notNull(),
 tiers:text("tiers").notNull(), experience:integer("experience").notNull(), bio:text("bio").notNull(),
 status:text("status").notNull(), available:integer("available").notNull(), created:text("created").notNull(), updated:text("updated").notNull()
});
export const requests = sqliteTable("alongside_requests",{
 id:text("id").primaryKey(), customer:text("customer").notNull(), email:text("email").notNull(), name:text("name").notNull(),
 tier:text("tier").notNull(), category:text("category").notNull(), area:text("area").notNull(), language:text("language").notNull(),
 gender_preference:text("gender_preference").notNull().default("No preference"),
 start:text("start").notNull(), end:text("end").notNull(), duration:integer("duration").notNull(), price:integer("price").notNull(),
 budget:integer("budget").notNull(), tasks:text("tasks").notNull(), meeting:text("meeting").notNull(),
 partner:text("partner"), preferred:text("preferred"), status:text("status").notNull(), rating:integer("rating"), review:text("review"),
 created:text("created").notNull(), updated:text("updated").notNull()
},(t)=>[index("alongside_customer_idx").on(t.customer),index("alongside_partner_schedule_idx").on(t.partner,t.start,t.end),index("alongside_requests_status_idx").on(t.status)]);
export const messages = sqliteTable("alongside_messages",{
 id:text("id").primaryKey(), request:text("request").notNull(), sender:text("sender").notNull(), role:text("role").notNull(),
 body:text("body").notNull(), created:text("created").notNull()
},t=>[index("alongside_messages_request_idx").on(t.request,t.created)]);
export const supportTickets=sqliteTable("alongside_support",{
 id:text("id").primaryKey(),owner:text("owner").notNull(),email:text("email").notNull(),topic:text("topic").notNull(),
 body:text("body").notNull(),status:text("status").notNull(),response:text("response"),created:text("created").notNull(),updated:text("updated").notNull()
},t=>[index("alongside_support_owner_idx").on(t.owner),index("alongside_support_status_idx").on(t.status)]);
