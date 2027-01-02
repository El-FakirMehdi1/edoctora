import { useQuery } from '@tanstack/react-query'
import { API_BASE_URL } from '@/config/auth'

export type Etape = { action: string; debut: string; fin: string; etat: string }
type Centre = { id: number; titre: string }
type Unite = Centre & { cedId: number | null; etablissement: string | null }
type Sujet = Centre & { formationId: number | null; laboId: number | null }
export type Catalogue = {
  centres: Centre[]
  laboratoires: Unite[]
  formations: Unite[]
  sujets: Sujet[]
}
async function read<T>(key: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(API_BASE_URL + '/api/public/' + key, { signal })
  if (!res.ok) throw Error('Indisponible')
  return res.json()
}
export function useCatalogue() {
  return useQuery({
    queryKey: ['catalogue-public'],
    queryFn: ({ signal }) => read<Catalogue>('catalogue', signal),
    staleTime: 30000,
    retry: 1,
  })
}
export function useAgenda() {
  return useQuery({
    queryKey: ['calendrier-diffuse'],
    queryFn: async ({ signal }) =>
      (await read<Etape[]>('campagne', signal)).sort(
        (a, b) => Date.parse(a.debut) - Date.parse(b.debut),
      ),
    refetchInterval: 30000,
    retry: 1,
  })
}
export const zone = 'Africa/Casablanca'
export const date = (
  val: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'long', timeStyle: 'short' },
) => new Date(val).toLocaleString('fr-FR', { ...options, timeZone: zone })
export const jour = (val: string) => new Date(val).toLocaleDateString('sv-SE', { timeZone: zone })
export const normal = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
