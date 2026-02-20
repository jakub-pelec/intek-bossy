export type Boss = {
  id: string
  region: string
  name: string
  felled: boolean
  deaths: number | null
  time: string | null
  raw: string | null
}

type GvizCell = {
  v: string | null
  f?: string | null
}

type GvizRow = {
  c: (GvizCell | null)[]
}

type GvizResponse = {
  table: {
    rows: GvizRow[]
  }
}

const SHEET_GVIZ_URL =
  'https://docs.google.com/spreadsheets/d/1L2_XRPK02K9VwE1YioC2GWZ5B9RZ3OxlcwA2bVywRb0/gviz/tq?tqx=out:json&gid=764704990'

function parseDeathsAndTime(value: string | null): {
  deaths: number | null
  time: string | null
} {
  if (!value) {
    return { deaths: null, time: null }
  }

  const match = value.match(/(\d+)\s*\/\s*(.+)/)
  if (!match) {
    return { deaths: null, time: value }
  }

  const deaths = Number.parseInt(match[1] ?? '', 10)
  const time = match[2]?.trim() ?? null

  return {
    deaths: Number.isNaN(deaths) ? null : deaths,
    time,
  }
}

/** Skip section headers, row numbers, "out of N", and footer credits. */
function isInvalidBossName(name: string): boolean {
  const s = name.trim()
  if (!s) return true
  // Pure numbers (row numbers or counts)
  if (/^\d+$/.test(s)) return true
  // Section headers from the sheet
  if (/^(Great Enemies|Minor Bosses|Remembrance Kills|Kill count)$/i.test(s)) return true
  // "out of N" in the name column
  if (/^out of \d+/i.test(s)) return true
  return false
}

/** Known area names used as section headers in the sheet (next rows are bosses from this location). */
const LOCATION_HEADERS = new Set(
  [
    'LIMGRAVE', 'CAELID', 'MT. GELMIR', 'LEYNDELL', 'DRAGONBARROW',
    'WEEPING PENINSULA', 'FORBIDDEN LANDS', 'SIOFRA RIVER', 'MOUNTAINTOPS OF THE GIANTS',
    'AINSEL RIVER', 'LIURNIA OF THE LAKES', 'NOKRON, ETERNAL CITY', 'DEEPROOT DEPTHS',
    'CONSECRATED SNOWFIELD', 'THE HALIGTREE', 'ALTUS PLATEAU', 'MOHGWYN PALACE',
    'CRUMBLING FARUM AZULA', 'LEYNDELL, ASHEN CAPITAL', 'LAKE OF ROT',
  ].map((x) => x.toUpperCase()),
)

/** True when the cell is a location header (section title), not deaths/time. */
function isLocationHeader(value: string | null): boolean {
  if (!value?.trim()) return false
  const key = value.trim().toUpperCase()
  if (LOCATION_HEADERS.has(key)) return true
  // Also match variants with commas
  if (LOCATION_HEADERS.has(key.replace(/,/g, ''))) return true
  return false
}

/** Skip footer/credit lines in the deaths-time column. */
function isCreditOrMeta(summary: string | null): boolean {
  if (!summary?.trim()) return false
  const s = summary.trim()
  if (/^out of \d+/i.test(s)) return true
  if (/REVISED BY\s+/i.test(s)) return true
  if (/SPREAD\s*SHEET\s*ORIGINALY\s*CREATED\s*BY/i.test(s)) return true
  if (/ORIGINALY\s*CREATED\s*BY/i.test(s)) return true
  return false
}

/** Region should be a real area name, not a number or sheet label. */
function isInvalidRegion(region: string): boolean {
  const s = region.trim()
  if (!s) return true
  if (/^\d+$/.test(s)) return true
  if (/^(Felled|DEATHS\/TIME|Kill count)$/i.test(s)) return true
  return false
}

export async function fetchBosses(): Promise<Boss[]> {
  const res = await fetch(SHEET_GVIZ_URL, {
    headers: {
      'Accept': 'application/json',
    },
  })

  const text = await res.text()

  // gviz returns "/*O_o*/\ngoogle.visualization.Query.setResponse(<json>);"
  const jsonMatch = text.match(/setResponse\(([\s\S]+)\);?/)
  if (!jsonMatch) {
    throw new Error('Unexpected Google Sheets response')
  }

  const data = JSON.parse(jsonMatch[1]) as GvizResponse
  const rows = data.table.rows
  if (!rows.length) return []

  // First row is skipped in the gviz response, so we use the known first row from the spreadsheet:
  // LIMGRAVE, Felled, DEATHS/TIME, CAELID, Felled, DEATHS/TIME, MT. GELMIR, Felled, DEATHS/TIME, Kill count
  const KNOWN_FIRST_ROW_REGIONS: Record<number, string> = {
    0: 'LIMGRAVE',
    3: 'CAELID',
    6: 'MT. GELMIR',
  }

  const currentRegionByCol: Record<number, string> = { ...KNOWN_FIRST_ROW_REGIONS }
  const DEFAULT_REGION_BY_COL: Record<number, string> = { ...KNOWN_FIRST_ROW_REGIONS }

  const bosses: Boss[] = []

  // First three regions in the sheet (by block order), used when API omits or mislabels header columns
  const FIRST_THREE_REGIONS = ['LIMGRAVE', 'CAELID', 'MT. GELMIR'] as const

  // All rows in the response are data rows (first row of sheet is skipped by API)
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex]
    const cells = row.c ?? []

    // Columns are grouped as [bossName, felledFlag, deaths/time] per region. Block index = col/3.
    for (let col = 0; col < cells.length; col += 3) {
      const blockIndex = col / 3
      // If the API omits the first column, first block can be (Felled, DEATHS/TIME, Boss) — try boss at col+2 for block 0
      const isFirstBlockShifted =
        blockIndex === 0 &&
        cells.length >= 3 &&
        /^(TRUE|FALSE)$/i.test((cells[0]?.v ?? '').toString().trim()) &&
        (cells[2]?.v ?? '').toString().trim().length > 0

      let bossCell: GvizCell | null
      let felledCell: GvizCell | null
      let summaryCell: GvizCell | null

      if (isFirstBlockShifted) {
        bossCell = cells[2] ?? null
        felledCell = cells[0] ?? null
        summaryCell = cells[1] ?? null
      } else {
        bossCell = cells[col] ?? null
        felledCell = cells[col + 1] ?? null
        summaryCell = cells[col + 2] ?? null
      }

      if (!bossCell) continue

      const rawName = bossCell?.v?.toString().trim() ?? ''
      if (!rawName) continue

      // Section header row: this cell is a location name; from now on this column block uses this region
      if (isLocationHeader(rawName)) {
        currentRegionByCol[col] = rawName.trim()
        continue
      }

      if (isInvalidBossName(rawName)) continue

      // Use column default (LIMGRAVE, CAELID, MT. GELMIR) when header is empty; use block index for first 3 blocks so they always get the right region
      const region =
        currentRegionByCol[col] ??
        (blockIndex < 3 ? FIRST_THREE_REGIONS[blockIndex] : DEFAULT_REGION_BY_COL[col] ?? 'Unknown region')
      if (isInvalidRegion(region)) continue

      const summary = summaryCell?.v?.toString().trim() ?? null

      if (isCreditOrMeta(summary)) continue

      // Summary cell is a location header (e.g. "CONSECRATED SNOWFIELD"); skip this cell
      if (isLocationHeader(summary)) continue

      const felledRaw = felledCell?.v?.toString().trim().toUpperCase() ?? ''
      const felled = felledRaw === 'TRUE'

      const { deaths, time } = parseDeathsAndTime(summary)

      bosses.push({
        id: `${region}-${rawName}`.toLowerCase().replace(/\s+/g, '-'),
        region,
        name: rawName,
        felled,
        deaths,
        time,
        raw: summary,
      })
    }
  }

  // Sort by region, then by name
  bosses.sort((a, b) => {
    if (a.region === b.region) {
      return a.name.localeCompare(b.name)
    }
    return a.region.localeCompare(b.region)
  })

  return bosses
}

