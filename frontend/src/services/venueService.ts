import { apiClient } from '../lib/axios';
import { normalizePage, type CreateVenueRequest, type SpringPage, type Venue } from '../types/api';

export const venueService = {
  async getVenues(): Promise<Venue[]> {
    const { data } = await apiClient.get<SpringPage<Venue> | Venue[]>('/venues');
    return normalizePage(data).content;
  },

  async getVenueById(id: number | string): Promise<Venue> {
    const { data } = await apiClient.get<Venue>(`/venues/${id}`);
    return data;
  },

  async createVenue(payload: CreateVenueRequest): Promise<Venue> {
    const { data } = await apiClient.post<Venue>('/venues', payload);
    return data;
  },
};
