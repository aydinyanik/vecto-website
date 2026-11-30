const search = document.querySelector('#faq-search');
const groups = [...document.querySelectorAll('.faq-group')];
const questions = [...document.querySelectorAll('details')];
const clear = document.querySelector('#clear');
const status = document.querySelector('#search-status');
const normalize = text => text.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let savedOpen = null;
function filterQuestions() {
  const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
  if (words.length && !savedOpen) savedOpen = new Set(questions.filter(q => q.open));
  let count = 0;
  for (const group of groups) {
    let visible = 0;
    for (const question of group.querySelectorAll('details')) {
      const text = normalize(group.querySelector('h2').textContent + ' ' + question.textContent);
      const match = words.every(word => text.includes(word));
      question.hidden = !match;
      if (words.length) question.open = match;
      else if (savedOpen) question.open = savedOpen.has(question);
      if (match) visible++;
    }
    group.hidden = visible === 0;
    count += visible;
  }
  if (!words.length) savedOpen = null;
  clear.hidden = !words.length;
  document.querySelector('.empty').hidden = count > 0;
  status.textContent = words.length ? `${count} matching ${count === 1 ? 'question' : 'questions'}` : '';
}
function resetSearch() {
  search.value = '';
  filterQuestions();
}
search.addEventListener('input', filterQuestions);
search.addEventListener('keydown', event => {
  if (event.key === 'Escape') { resetSearch(); search.focus({preventScroll: true}); }
});
document.querySelector('form').addEventListener('submit', event => event.preventDefault());
clear.addEventListener('click', () => { resetSearch(); search.focus({preventScroll: true}); });
document.querySelector('#reset').addEventListener('click', () => { resetSearch(); search.focus(); });
document.querySelectorAll('.categories a').forEach(link => {
  link.addEventListener('click', () => {
    resetSearch();
    document.querySelectorAll('.categories a').forEach(item => item.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'location');
  });
});
function openLinkedQuestion() {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('details')) target.open = true;
}
window.addEventListener('hashchange', openLinkedQuestion);
openLinkedQuestion();
