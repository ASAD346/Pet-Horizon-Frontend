import { API_ENDPOINTS } from '@/constants/api';
import { apiRequest } from '@/lib/api/client';
import { getErrorMessage } from '@/lib/api/errors';
import { log } from '@/lib/log';

const SCOPE = 'FeedbackAPI';

export interface FeedbackRequest extends Record<string, any> {
  rating: number;
  comment: string;
  name?: string;
  email?: string;
  petId?: string;
}

export interface FeedbackResponse {
  success: boolean;
  message: string;
}

export async function submitFeedback(
  token: string | null,
  payload: FeedbackRequest
): Promise<FeedbackResponse> {
  log.info(SCOPE, 'POST /contact/send (feedback)', { rating: payload.rating });
  if (!token) {
    throw new Error('Please sign in to send feedback.');
  }
  const rating = Number(payload.rating) || 0;
  const comment = (payload.comment || '').trim();
  const data = await apiRequest<{ success: boolean; message: string }>(
    API_ENDPOINTS.feedback.submit,
    {
      method: 'POST',
      token,
      body: {
        name: payload.name || 'Pet Horizon User',
        email: payload.email || '',
        subject: `App feedback (${rating}/5)`,
        message: comment || `Rated ${rating}/5`,
        petId: payload.petId,
      },
    }
  );
  log.ok(SCOPE, 'Feedback submitted successfully');
  return { success: data.success !== false, message: data.message || 'Thank you for your feedback!' };
}
