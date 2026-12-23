/* Gera tabuleiros 6x6 da Vertente com solução única.
 * gcc -O3 -march=native -o /tmp/g6 tools/gerar_6x6.c && /tmp/g6 QTD SEMENTE > niveis6x6.json
 * Enumerar os 812 milhões de quadrados 6x6 é inviável; aqui a unicidade é provada por busca
 * com corte: cada pista tem um mínimo garantido e um máximo possível de casas molhadas. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define N 6
#define C 36
static int viz[C][4], nv[C], v[C], sol[C], pista[C];
static int L[N], K[N];
static long nos, limite;
static int achou;
static int molha(const int *g, int s) {
  int f[C], t = 0, h = 0; char vis[C] = {0};
  f[t++] = s; vis[s] = 1;
  while (h < t) { int a = f[h++]; for (int i = 0; i < nv[a]; i++) { int b = viz[a][i]; if (!vis[b] && g[b] < g[a]) { vis[b] = 1; f[t++] = b; } } }
  return t;
}
static inline int dom(int j) { return 63 & ~(L[j / N] | K[j % N]); }
static int coerente(void) {
  for (int s = 0; s < C; s++) if (pista[s]) {
    int f[C * 8], t = 0, h = 0, teto[C], n = 0; memset(teto, 0, sizeof teto);
    /* máximo: casa vazia vale o maior valor que ainda pode ter abaixo da anterior */
    int d = v[s] ? v[s] : 32 - __builtin_clz(dom(s) | 1);
    teto[s] = d; f[t++] = s;
    while (h < t && t < C * 8 - 4) { int a = f[h++]; for (int i = 0; i < nv[a]; i++) { int b = viz[a][i], m;
      if (v[b]) { m = v[b] < teto[a] ? v[b] : 0; }
      else { int q = dom(b) & ((1 << (teto[a] - 1)) - 1); m = q ? 32 - __builtin_clz(q) : 0; }
      if (m > teto[b]) { teto[b] = m; f[t++] = b; } } }
    for (int j = 0; j < C; j++) n += teto[j] > 0;
    if (n < pista[s]) return 0;
    if (v[s]) { /* mínimo: só o que já está preenchido */
      char vis[C] = {0}; t = h = 0; f[t++] = s; vis[s] = 1;
      while (h < t) { int a = f[h++]; for (int i = 0; i < nv[a]; i++) { int b = viz[a][i]; if (!vis[b] && v[b] && v[b] < v[a]) { vis[b] = 1; f[t++] = b; } } }
      if (t > pista[s]) return 0;
    }
  }
  return 1;
}
static void busca(int falta) {
  if (achou > 1 || nos > limite) return;
  if (!falta) { for (int s = 0; s < C; s++) if (pista[s] && molha(v, s) != pista[s]) return; achou++; return; }
  int m = -1, mb = 99;
  for (int j = 0; j < C; j++) if (!v[j]) { int b = __builtin_popcount(dom(j)) * 2 - (pista[j] > 0); if (b < mb) { mb = b; m = j; } }
  for (int q = dom(m); q; q &= q - 1) {
    int x = __builtin_ctz(q); nos++;
    v[m] = x + 1; L[m / N] |= 1 << x; K[m % N] |= 1 << x;
    if (coerente()) busca(falta - 1);
    v[m] = 0; L[m / N] &= ~(1 << x); K[m % N] &= ~(1 << x);
  }
}
static int unico(void) { memset(v, 0, sizeof v); memset(L, 0, sizeof L); memset(K, 0, sizeof K); nos = achou = 0; busca(C); return achou == 1 && nos <= limite; }
static void emb(int *a, int n) { for (int i = n - 1; i > 0; i--) { int j = rand() % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } }
static int cheia(int j) { if (j == C) return 1; int o[N]; for (int i = 0; i < N; i++) o[i] = i; emb(o, N);
  for (int i = 0; i < N; i++) if (dom(j) >> o[i] & 1) { L[j / N] |= 1 << o[i]; K[j % N] |= 1 << o[i]; sol[j] = o[i] + 1; if (cheia(j + 1)) return 1; L[j / N] &= ~(1 << o[i]); K[j % N] &= ~(1 << o[i]); }
  return 0; }
int main(int ac, char **av) {
  int q = atoi(av[1]); srand(atoi(av[2])); limite = ac > 3 ? atol(av[3]) : 400000;
  for (int j = 0; j < C; j++) { int r = j / N, c = j % N; if (r) viz[j][nv[j]++] = j - N; if (c < N - 1) viz[j][nv[j]++] = j + 1; if (r < N - 1) viz[j][nv[j]++] = j + N; if (c) viz[j][nv[j]++] = j - 1; }
  printf("[");
  for (int k = 0; k < q;) {
    memset(L, 0, sizeof L); memset(K, 0, sizeof K); cheia(0);
    for (int j = 0; j < C; j++) pista[j] = molha(sol, j);
    if (!unico()) continue;
    int o[C]; for (int j = 0; j < C; j++) o[j] = j; emb(o, C);
    for (int i = 0; i < C; i++) { int g = pista[o[i]]; pista[o[i]] = 0; if (!unico()) pista[o[i]] = g; }
    unico(); int n = 0; for (int j = 0; j < C; j++) n += pista[j] > 0;
    fprintf(stderr, "6x6: %d pistas, %ld nos\n", n, nos);
    printf("%s{\"n\":6,\"grau\":0,\"passos\":%ld,\"pistas\":{", k++ ? "," : "", nos);
    for (int j = 0, p = 0; j < C; j++) if (pista[j]) printf("%s\"%d\":%d", p++ ? "," : "", j, pista[j]);
    printf("},\"solucao\":["); for (int j = 0; j < C; j++) printf("%s%d", j ? "," : "", sol[j]); printf("],\"dicas\":[]}");
    fflush(stdout);
  }
  printf("]\n");
}
