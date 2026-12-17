/** Keep the protocol outside the editable website field, including pasted URLs. */
export const websiteAddress = (value: string) => value.trim().replace(/^(?:https?:\/\/)+/i, '')

export const websiteUrl = (value: string) => {
  const address = websiteAddress(value)
  return address ? `https://${address}` : ''
}