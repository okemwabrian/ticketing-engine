import { apiClient } from '../lib/axios';
import { normalizePage, type CreateSeatsRequest, type SeatItem, type SpringPage } from '../types/api';

export const seatService = {
  async getSeatsByEvent(eventId: number | string): Promise<SeatItem[]> {
    const { data } = await apiClient.get<SpringPage<SeatItem> | SeatItem[]>(`/events/${eventId}/seats`);
    return normalizePage(data).content;
  },

  async createSeats(eventId: number | string, payload: CreateSeatsRequest): Promise<SeatItem[]> {
    const { data } = await apiClient.post<SeatItem[] | SeatItem>(`/events/${eventId}/seats`, payload);
    return Array.isArray(data) ? data : [data];
  },
};
