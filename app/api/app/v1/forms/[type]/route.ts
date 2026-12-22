import {fail, handle, ok, preflight} from '@/lib/server/app/http';
import {submitForm} from '@/lib/actions/submit-form';
import {maxDocumentBytes} from '@/lib/forms';

export const OPTIONS = preflight;
export const dynamic = 'force-dynamic';

/** The website's own forms: same checks, same inbox in Admin → Messages, same email to the owner. */
export const POST = handle(async (request, {params}) => {
  if (Number(request.headers.get('content-length')) > maxDocumentBytes + 100_000) return fail('Files must be 4 MB or smaller.', 413);
  const data = await request.formData().catch(() => null);
  if (!data) return fail('The form could not be read. Please try again.');
  const result = await submitForm((await params).type, {status: 'idle'}, data);
  return result.status === 'success' ? ok({reference: result.reference}) : fail(result.message || 'Please check the form.', 400, {errors: result.errors || {}});
});
