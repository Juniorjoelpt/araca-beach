// Período natalino: 1º de dezembro a 6 de janeiro (Dia de Reis). Fora dele os enfeites não aparecem.
export function emNatal(data = new Date()) {
  return data.getMonth() === 11 || (data.getMonth() === 0 && data.getDate() <= 6)
}
