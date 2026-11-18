// One helper for every call to the backend.
// api('jobs') reads; api('intake', { text }) sends.
// It throws an Error with a message that can be shown to the person as it is.
export async function api(path, body) {
  const options =
    body === undefined
      ? {}
      : body instanceof FormData
        ? { method: 'POST', body } // a form with files
        : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  let response;
  try {
    response = await fetch('/api/' + path, options);
  } catch {
    throw new Error('The site could not be reached. Check your connection and try again');
  }
  let data = {};
  try {
    data = await response.json();
  } catch {
    // no JSON in the reply
  }
  if (!response.ok) {
    throw new Error(typeof data.detail === 'string' ? data.detail : 'Check what you typed and try again');
  }
  if (data.ok === false) {
    throw new Error((data.errors || [data.error || 'That did not work. Try again']).join('. '));
  }
  return data;
}
