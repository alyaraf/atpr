const EXTRAS = [['Fleet size', 'fleet'], ['Location', 'region'], ['Vehicle', 'vehicle'], ['Starting point', 'plan'], ['Modules', 'modules'], ['Wants to know', 'needs']]

/** Shapes either form into the columns of the enquiry sheet (google-apps-script.gs in the Autonoma-Solutions repo). It has no fleet columns, so those go in the message. */
export function sheetRow(data) {
  const [first, ...rest] = data.name.trim().split(/\s+/)
  return {
    first,
    last: rest.join(' '),
    email: data.email.trim(),
    phone: '',
    company: (data.company || '').trim(),
    website: '',
    interests: data.source === 'configurator' ? 'Fleet configurator' : 'Contact form',
    msg: [(data.message || data.notes || '').trim(), ...EXTRAS.filter(([, key]) => data[key]).map(([label, key]) => `${label}: ${data[key]}`)].filter(Boolean).join('\n'),
    page: data.url,
  }
}
