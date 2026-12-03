import { apiClient, ApiError } from '../lib/axios';
import {
  normalizePage,
  type AnnouncementItem,
  type CreateAnnouncementRequest,
  type CreateDiscountRequest,
  type CreateEventRequest,
  type DiscountItem,
  type EventItem,
  type SpringPage,
  type UpdateEventRequest,
} from '../types/api';

export const eventService = {
  async getEvents(page = 0, size = 9): Promise<SpringPage<EventItem>> {
    const { data } = await apiClient.get<SpringPage<EventItem> | EventItem[]>('/events', {
      params: { page, size },
    });
    return normalizePage(data);
  },

  async getOrganizerEvents(): Promise<EventItem[]> {
    try {
      const { data } = await apiClient.get<SpringPage<EventItem> | EventItem[]>('/events/organizer');
      return normalizePage(data).content;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        const page = await eventService.getEvents(0, 50);
        return page.content;
      }
      throw err;
    }
  },

  async getEventById(id: number | string): Promise<EventItem> {
    const { data } = await apiClient.get<EventItem>(`/events/${id}`);
    return data;
  },

  async createEvent(payload: CreateEventRequest): Promise<EventItem> {
    const { data } = await apiClient.post<EventItem>('/events', payload);
    return data;
  },

  async updateEvent(id: number | string, payload: UpdateEventRequest): Promise<EventItem> {
    const { data } = await apiClient.put<EventItem>(`/events/${id}`, payload);
    return data;
  },

  async publishEvent(id: number | string): Promise<EventItem> {
    try {
      const { data } = await apiClient.patch<EventItem>(`/events/${id}/publish`);
      return data;
    } catch (err) {
      if (err instanceof ApiError && err.status === 405) {
        const { data } = await apiClient.put<EventItem>(`/events/${id}/publish`);
        return data;
      }
      throw err;
    }
  },

  async getDiscounts(eventId: number | string): Promise<DiscountItem[]> {
    const { data } = await apiClient.get<DiscountItem[]>(`/events/${eventId}/discounts`);
    return Array.isArray(data) ? data : [];
  },

  async createDiscount(eventId: number | string, payload: CreateDiscountRequest): Promise<DiscountItem> {
    const { data } = await apiClient.post<DiscountItem>(`/organizer/events/${eventId}/discounts`, payload);
    return data;
  },

  async getAnnouncements(eventId: number | string): Promise<AnnouncementItem[]> {
    const { data } = await apiClient.get<AnnouncementItem[]>(`/events/${eventId}/announcements`);
    return Array.isArray(data) ? data : [];
  },

  async createAnnouncement(
    eventId: number | string,
    payload: CreateAnnouncementRequest,
  ): Promise<AnnouncementItem> {
    const { data } = await apiClient.post<AnnouncementItem>(
      `/organizer/events/${eventId}/announcements`,
      payload,
    );
    return data;
  },
};
