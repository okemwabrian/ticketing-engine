import { apiClient } from '../lib/axios';
import {
  normalizePage,
  type CreateSeatsRequest,
  type SeatItem,
  type SeatSummaryResponse,
  type SpringPage,
} from '../types/api';

export const seatService = {
  async getSeatsByEvent(eventId: number | string): Promise<SeatItem[]> {
    const { data } = await apiClient.get<SpringPage<SeatItem> | SeatItem[]>(`/events/${eventId}/seats`);
    return normalizePage(data).content;
  },

  async getSeatSummary(eventId: number | string): Promise<SeatSummaryResponse> {
    const { data } = await apiClient.get<SeatSummaryResponse>(`/events/${eventId}/seat-summary`);
    return data;
  },

  async createSeats(eventId: number | string, payload: CreateSeatsRequest): Promise<SeatItem[]> {
    const { data } = await apiClient.post<SeatItem[] | SeatItem>(`/events/${eventId}/seats`, payload);
    return Array.isArray(data) ? data : [data];
  },
};
