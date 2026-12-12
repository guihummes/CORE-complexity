export const COMPLEXITY_OPTIONS = Object.freeze([
  {
    id: 'O(V + E)',
    label: 'O(V + E)',
    subtitle: { pt: 'linear', en: 'linear' },
    keyHint: '1',
    themeClass: 'btn-linear',
    frameImage: 'assets/greenb.png'
  },
  {
    id: 'O(E log V)',
    label: 'O(E log V)',
    subtitle: { pt: 'linearítmica', en: 'linearithmic' },
    keyHint: '2',
    themeClass: 'btn-linearithmic',
    frameImage: 'assets/yellowb.png'
  },
  {
    id: 'O(V²)',
    label: 'O(V²)',
    subtitle: { pt: 'quadrática', en: 'quadratic' },
    keyHint: '3',
    themeClass: 'btn-quadratic',
    frameImage: 'assets/orangeb.png'
  },
  {
    id: 'O(V!)',
    label: 'O(V!)',
    subtitle: { pt: 'fatorial', en: 'factorial' },
    keyHint: '4',
    themeClass: 'btn-factorial',
    frameImage: 'assets/redb.png'
  }
]);

export const ALGORITHMS = Object.freeze([
  // O(V + E) - linear
  {
    id: 'bfs',
    name: { pt: 'Busca em Largura (BFS)', en: 'Breadth-First Search (BFS)' },
    complexity: 'O(V + E)'
  },
  {
    id: 'dfs',
    name: { pt: 'Busca em Profundidade (DFS)', en: 'Depth-First Search (DFS)' },
    complexity: 'O(V + E)'
  },
  {
    id: 'topo-sort',
    name: { pt: 'Ordenação Topológica', en: 'Topological Sort' },
    complexity: 'O(V + E)'
  },
  {
    id: 'hierholzer',
    name: { pt: 'Ciclo Euleriano (Hierholzer)', en: 'Eulerian Circuit (Hierholzer)' },
    complexity: 'O(V + E)'
  },
  {
    id: 'tarjan',
    name: { pt: 'Componentes Fortemente Conexos (Tarjan)', en: 'Strongly Connected Components (Tarjan)' },
    complexity: 'O(V + E)'
  },

  // O(E log V) - linearithmic
  {
    id: 'dijkstra-heap',
    name: { pt: 'Dijkstra (com Min-Heap)', en: 'Dijkstra (with Min-Heap)' },
    complexity: 'O(E log V)'
  },
  {
    id: 'prim-heap',
    name: { pt: 'Algoritmo de Prim (com Heap)', en: "Prim's Algorithm (with Heap)" },
    complexity: 'O(E log V)'
  },
  {
    id: 'kruskal',
    name: { pt: 'Algoritmo de Kruskal', en: "Kruskal's Algorithm" },
    complexity: 'O(E log V)'
  },

  // O(V²) - quadratic
  {
    id: 'dijkstra-matrix',
    name: { pt: 'Dijkstra (Matriz de Adjacência / sem Heap)', en: 'Dijkstra (Adjacency Matrix / no Heap)' },
    complexity: 'O(V²)'
  },
  {
    id: 'prim-matrix',
    name: { pt: 'Prim (Matriz de Adjacência)', en: "Prim's (Adjacency Matrix)" },
    complexity: 'O(V²)'
  },

  // O(V!) - factorial
  {
    id: 'tsp-bruteforce',
    name: { pt: 'Caixeiro Viajante (Força Bruta)', en: 'Traveling Salesman (Brute Force)' },
    complexity: 'O(V!)'
  },
  {
    id: 'hamiltonian-perm',
    name: { pt: 'Busca de Ciclo Hamiltoniano (Permutação)', en: 'Hamiltonian Cycle Search (Permutation)' },
    complexity: 'O(V!)'
  }
]);
