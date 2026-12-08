async function request(url, options) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

export const comparePrompts = (payload) =>
  request('/api/ai/compare', { method: 'POST', body: JSON.stringify(payload) });

export const getPrompts = () => request('/api/prompts');

export const savePrompt = (payload) =>
  request('/api/prompts', { method: 'POST', body: JSON.stringify(payload) });

export const deletePrompt = (id) => request(`/api/prompts/${id}`, { method: 'DELETE' });
