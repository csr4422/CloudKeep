export function errorMessage(error) {
  const data = error.response?.data
  if (error.response?.status === 400 && data && typeof data === 'object') {
    return Object.values(data).flat().filter((message) => typeof message === 'string').join(' ') || 'The request was rejected.'
  }
  return 'Could not complete this action. Please try again.'
}
