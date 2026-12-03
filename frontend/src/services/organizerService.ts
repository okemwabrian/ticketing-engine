import { apiClient } from '../lib/axios';
import type {
  OrganizerProfile,
  OrganizerProfileRequest,
  PublicOrganizerProfile,
} from '../types/api';

export const organizerService = {
  async getMyProfile(): Promise<OrganizerProfile | null> {
    const response = await apiClient.get<OrganizerProfile>('/organizer/profile');
    if (response.status === 204 || !response.data) {
      return null;
    }
    return response.data;
  },

  async upsertProfile(payload: OrganizerProfileRequest): Promise<OrganizerProfile> {
    const { data } = await apiClient.post<OrganizerProfile>('/organizer/profile', payload);
    return data;
  },

  async getEventOrganizer(eventId: number | string): Promise<PublicOrganizerProfile> {
    const { data } = await apiClient.get<PublicOrganizerProfile>(`/events/${eventId}/organizer`);
    return data;
  },
};
