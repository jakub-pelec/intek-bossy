import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchBosses, type Boss } from './lib/sheets'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card'
import { Badge } from './components/ui/badge'
import { Collapsible } from './components/ui/collapsible'
import { Skeleton } from './components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './components/ui/table'

function App() {
  const [bosses, setBosses] = useState<Boss[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchBosses()
      setBosses(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load boss data from Google Sheets',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const totalDone = bosses.filter((b) => b.felled).length
  const donePercent =
    bosses.length > 0 ? Math.round((totalDone / bosses.length) * 100) : 0

  const totalDeaths = useMemo(
    () => bosses.reduce((sum, b) => sum + (b.deaths ?? 0), 0),
    [bosses],
  )

  const totalTimeSeconds = useMemo(() => {
    const parseTime = (s: string | null): number => {
      if (!s?.trim()) return 0
      const h = s.match(/(\d+)\s*h/i)?.[1]
      const min = s.match(/(\d+)\s*min/i)?.[1]
      const sec = s.match(/(\d+)\s*s/i)?.[1]
      return (parseInt(h ?? '0', 10) * 3600) + (parseInt(min ?? '0', 10) * 60) + parseInt(sec ?? '0', 10)
    }
    return bosses.reduce((sum, b) => sum + parseTime(b.time), 0)
  }, [bosses])

  const totalTimeFormatted = useMemo(() => {
    if (totalTimeSeconds <= 0) return '—'
    const h = Math.floor(totalTimeSeconds / 3600)
    const m = Math.floor((totalTimeSeconds % 3600) / 60)
    const s = totalTimeSeconds % 60
    const parts: string[] = []
    if (h > 0) parts.push(`${h}h`)
    if (m > 0) parts.push(`${m}min`)
    if (s > 0 || parts.length === 0) parts.push(`${s}s`)
    return parts.join(' ')
  }, [totalTimeSeconds])

  const parseTimeToSeconds = useCallback((s: string | null): number => {
    if (!s?.trim()) return 0
    const h = s.match(/(\d+)\s*h/i)?.[1]
    const min = s.match(/(\d+)\s*min/i)?.[1]
    const sec = s.match(/(\d+)\s*s/i)?.[1]
    return (parseInt(h ?? '0', 10) * 3600) + (parseInt(min ?? '0', 10) * 60) + parseInt(sec ?? '0', 10)
  }, [])

  const bossWithLongestTime = useMemo(() => {
    let best: Boss | null = null
    let bestSec = 0
    for (const b of bosses) {
      if (!b.felled || !b.time) continue
      const sec = parseTimeToSeconds(b.time)
      if (sec > bestSec) {
        bestSec = sec
        best = b
      }
    }
    return best
  }, [bosses, parseTimeToSeconds])

  const bossWithMostDeaths = useMemo(() => {
    let best: Boss | null = null
    let bestDeaths = -1
    for (const b of bosses) {
      if (!b.felled) continue
      const d = b.deaths ?? 0
      if (d > bestDeaths) {
        bestDeaths = d
        best = b
      }
    }
    return best
  }, [bosses])

  const wikiUrl = (name: string) =>
    `https://eldenring.wiki.fextralife.com/${encodeURIComponent(name)}`

  function sectionHeaderBg(doneCount: number, total: number): string {
    if (total === 0) return 'bg-[#1f1f23]'
    if (doneCount === 0) return 'bg-red-950/80'
    if (doneCount === total) return 'bg-emerald-900/70'
    const pct = (doneCount / total) * 100
    if (pct < 34) return 'bg-amber-950/80'
    if (pct < 67) return 'bg-amber-900/75'
    return 'bg-orange-800/70'
  }

  const bossesByRegion = useMemo(() => {
    const map = new Map<string, Boss[]>()
    for (const boss of bosses) {
      const list = map.get(boss.region) ?? []
      list.push(boss)
      map.set(boss.region, list)
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [bosses])

  return (
    <div className="relative min-h-screen text-[#efeff1]">
      <div className="app-bg" aria-hidden>
        <div className="bg-orb bg-orb-1" />
        <div className="bg-orb bg-orb-2" />
      </div>
      <main className="relative mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 lg:px-8">
        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              <span className="bg-gradient-to-r from-violet-400 to-[var(--twitch-purple)] bg-clip-text text-transparent">
                Intekk
              </span>
              {' · '}
              <span className="text-[#efeff1]">Elden Ring Boss Tracker</span>
            </h1>
            <a
              href="https://www.twitch.tv/intekk"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-[var(--twitch-purple)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--twitch-purple-hover)]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
              </svg>
              Watch on Twitch
            </a>
          </div>
          <p className="max-w-2xl text-sm text-[#adadb8] m-auto">
            Live view of the current run&apos;s bosses from the stream. Data from the
            shared Google Sheet — refresh the page to sync.
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[#adadb8]">
            Stats
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-[#efeff1]">Total deaths</CardTitle>
                <CardDescription>Across all bosses this run.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-[#efeff1]">
                  {loading && bosses.length === 0 ? '—' : totalDeaths.toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-[#efeff1]">Total time on bosses</CardTitle>
                <CardDescription>Combined time spent on defeated bosses.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-[#efeff1]">
                  {loading && bosses.length === 0 ? '—' : totalTimeFormatted}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-[#efeff1]">Most deaths</CardTitle>
                <CardDescription>Boss that took the most attempts.</CardDescription>
              </CardHeader>
              <CardContent>
                {loading && bosses.length === 0 ? (
                  <p className="text-[#efeff1]">—</p>
                ) : bossWithMostDeaths ? (
                  <p className="text-[#efeff1]">
                    <a
                      href={wikiUrl(bossWithMostDeaths.name)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[var(--twitch-purple)] underline-offset-2 hover:text-[var(--twitch-purple-hover)]"
                    >
                      {bossWithMostDeaths.name}
                    </a>
                    <span className="mt-1 block text-2xl font-bold text-red-400">
                      {bossWithMostDeaths.deaths ?? 0} deaths
                    </span>
                  </p>
                ) : (
                  <p className="text-[#adadb8]">—</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-[#efeff1]">Longest fight</CardTitle>
                <CardDescription>Boss that took the longest to finish.</CardDescription>
              </CardHeader>
              <CardContent>
                {loading && bosses.length === 0 ? (
                  <p className="text-[#efeff1]">—</p>
                ) : bossWithLongestTime ? (
                  <p className="text-[#efeff1]">
                    <a
                      href={wikiUrl(bossWithLongestTime.name)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[var(--twitch-purple)] underline-offset-2 hover:text-[var(--twitch-purple-hover)]"
                    >
                      {bossWithLongestTime.name}
                    </a>
                    <span className="mt-1 block text-2xl font-bold text-amber-400">
                      {bossWithLongestTime.time}
                    </span>
                  </p>
                ) : (
                  <p className="text-[#adadb8]">—</p>
                )}
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-violet-800/60 bg-gradient-to-b from-violet-950/30 to-[#18181b]">
            <CardHeader>
              <CardTitle className="text-[#efeff1]">Bosses tracked</CardTitle>
              <CardDescription>Total in the sheet.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-violet-300">{bosses.length || '—'}</p>
            </CardContent>
          </Card>
          <Card className="relative overflow-hidden">
            <div
              className="absolute bottom-0 left-0 right-0 bg-emerald-900/40 transition-[height] duration-500"
              style={{ height: `${donePercent}%` }}
              aria-hidden
            />
            <CardHeader className="relative">
              <CardTitle className="text-[#efeff1]">Done</CardTitle>
              <CardDescription>Completed this run.</CardDescription>
            </CardHeader>
            <CardContent className="relative">
              <p className="text-3xl font-bold text-emerald-400">{totalDone || '—'}</p>
              <p className="mt-1 text-sm font-medium text-emerald-300/90">{donePercent}%</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-[#efeff1]">Spreadsheet</CardTitle>
              <CardDescription>Source data.</CardDescription>
            </CardHeader>
            <CardContent>
              <a
                href="https://docs.google.com/spreadsheets/d/1L2_XRPK02K9VwE1YioC2GWZ5B9RZ3OxlcwA2bVywRb0/edit?gid=764704990"
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-[var(--twitch-purple)] underline underline-offset-4 hover:text-[var(--twitch-purple-hover)]"
              >
                Open sheet
              </a>
            </CardContent>
          </Card>
          <Card className="border-violet-800/60 bg-gradient-to-b from-violet-950/30 to-[#18181b]">
            <CardHeader>
              <CardTitle className="text-[#efeff1]">Stream</CardTitle>
              <CardDescription>Watch live.</CardDescription>
            </CardHeader>
            <CardContent>
              <a
                href="https://www.twitch.tv/intekk"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--twitch-purple)] hover:text-[var(--twitch-purple-hover)]"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
                </svg>
                twitch.tv/intekk
              </a>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-[#efeff1]">Boss list</CardTitle>
              <CardDescription>
                By region — deaths and time when done.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {loading && bosses.length === 0 ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                <>
                  <Badge variant="secondary" className="border-violet-800/60 bg-violet-950/40 text-violet-200">
                    Refreshed on load
                  </Badge>
                  <button
                    type="button"
                    onClick={() => load()}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-medium text-[#efeff1] transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--twitch-purple)] disabled:opacity-60 disabled:pointer-events-none"
                    aria-label="Refresh data"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={loading ? 'animate-spin' : undefined}
                      aria-hidden
                    >
                      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                      <path d="M3 3v5h5" />
                      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                      <path d="M16 21h5v-5" />
                    </svg>
                    Refresh
                  </button>
                </>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-9 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {bossesByRegion.map(([region, regionBosses]) => {
                  const doneCount = regionBosses.filter((b) => b.felled).length
                  const total = regionBosses.length
                  const regionPercent = total > 0 ? Math.round((doneCount / total) * 100) : 0
                  return (
                    <Collapsible
                      key={region}
                      defaultOpen={false}
                      triggerClassName={sectionHeaderBg(doneCount, total)}
                      trigger={
                        <>
                          <span className="font-semibold uppercase tracking-wide text-[#efeff1]">{region}</span>
                          <span className="text-[#adadb8] tabular-nums">
                            {doneCount} / {total} done ({regionPercent}%)
                          </span>
                        </>
                      }
                    >
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Boss</TableHead>
                            <TableHead className="w-[120px]">Status</TableHead>
                            <TableHead className="w-[100px]">Deaths</TableHead>
                            <TableHead className="w-[120px]">Time</TableHead>
                            <TableHead className="w-[160px]">Raw</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {regionBosses.map((boss) => (
                            <TableRow
                              key={boss.id}
                              className={
                                boss.felled
                                  ? 'bg-emerald-950/20 hover:bg-emerald-950/30'
                                  : 'bg-[#1f1f23] hover:bg-white/[0.03]'
                              }
                            >
                              <TableCell className="font-medium">
                                <a
                                  href={wikiUrl(boss.name)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[#efeff1] underline decoration-white/20 underline-offset-2 transition-colors hover:decoration-[var(--twitch-purple)] hover:text-[var(--twitch-purple)]"
                                >
                                  {boss.name}
                                </a>
                              </TableCell>
                              <TableCell>
                                <Badge variant={boss.felled ? 'success' : 'pending'}>
                                  {boss.felled ? 'Done' : 'Not yet'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-[#adadb8]">
                                {boss.deaths ?? '—'}
                              </TableCell>
                              <TableCell className="text-[#adadb8]">
                                {boss.time ?? '—'}
                              </TableCell>
                              <TableCell className="text-xs text-[#6b6b7b]">
                                {boss.raw ?? '—'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </Collapsible>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default App
