/*
 * Lab entry: /lab.html opens the battle test bench, /lab.html?view=models the model viewer.
 */
if (new URLSearchParams(location.search).get('view') === 'models') {
  void import('./models');
} else {
  void import('./main');
}
