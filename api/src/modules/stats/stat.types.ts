export interface RecordStatInput {
  listingType: string;
  listingSlug: string;
  eventType: string; // view, call, website_visit, lead, review, whatsapp, impression, click, application_click
  userId?: number | null;
  ipAddress?: string;
  userAgent?: string;
}

export interface StatEventFilterQuery {
  startDate?: string | undefined;
  endDate?: string | undefined;
}
