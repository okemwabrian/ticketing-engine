import { apiClient, ApiError } from '../lib/axios';
import { normalizePage, type CreateEventRequest, type EventItem, type SpringPage } from '../types/api';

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
};
