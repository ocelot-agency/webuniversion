// El sitio publicado usa el POST nativo de Netlify Forms.
const vistaLocal = location.protocol === 'file:' ||
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

if (vistaLocal) {
  document.querySelector('#accion-consulta').textContent = 'Revisar consulta';
  document.querySelector('#aviso-local').hidden = false;

  const form = document.querySelector('#consulta');
  const review = document.querySelector('#revision');
  const fields = review.querySelector('dl');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    fields.replaceChildren();
    for (const control of form.querySelectorAll(':scope > label input, :scope > label select, :scope > label textarea')) {
      if (!control.value.trim()) continue;
      const label = control.labels[0].cloneNode(true);
      label.querySelector('input, select, textarea').remove();
      const term = document.createElement('dt');
      term.textContent = label.textContent.replace('(opcional)', '').trim();
      const value = document.createElement('dd');
      value.textContent = control.value.trim();
      fields.append(term, value);
    }
    review.showModal();
  });
}
