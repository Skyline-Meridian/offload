/** The league tables of the home page. Static content, updated once per season (GEN-6.5). */

export type LeagueRow = { league: string; teams: string; dates: string }
export type LeagueTable = { id: string; label: string; rows: LeagueRow[] }

/** The teams of a league as a list: the text is split at the commas and the full stop at the end is dropped. */
export function splitTeams(teams: string): string[] {
  return teams
    .replace(/\.$/, '')
    .split(',')
    .map((team) => team.trim())
    .filter(Boolean)
}

export const leagueTables: LeagueTable[] = [
  {
    id: 'england',
    label: 'England Leagues',
    rows: [
      {
        league: "Premiership Women's Rugby (PWR)",
        teams:
          'Gloucester-Hartpury, Bristol Bears, Saracens, Exeter Chiefs, Loughborough Lightning, Sale Sharks, Leicester Tigers, Ealing Trailfinders Women, Harlequins.',
        dates: 'September-May',
      },
      {
        league: 'Championship 1 North',
        teams:
          'Barnsley Ladies, Cheltenham Tigers, Firwood Waterloo Ladies, Kenilworth Women, Lichfield Ladies, Novocastrians Women, Old Albanian Saints, West Park Leeds Ladies.',
        dates: 'September-April',
      },
      {
        league: 'Championship 1 South',
        teams:
          'Bath Ladies, Blackheath Ladies, Buckingham Swans, Henley Hawks Women, Reading Abbey Ladies, Richmond Women, Sutton & Epsom Ladies, Thurrock T-Birds',
        dates: 'September-April',
      },
      {
        league: 'Championship 2 North',
        teams:
          'Bishop Auckland Ladies, Cumbrian Cougars, Halifax Ladies, Hull Ionians Ladies, Manchester Ladies, Scunthorpe Ladies, Sheffield Ladies, West Bridgford Ladies.',
        dates: 'September-April',
      },
      {
        league: 'Championship 2 South',
        teams:
          'Basingstoke Ladies, Hove Ladies, London Irish Ladies, Plymouth Albion Ladies, Southampton Ladies, Southwold Swallows, Supermarine Ladies, Trojans Ladies.',
        dates: 'September-April',
      },
    ],
  },
  {
    id: 'france',
    label: 'France Leagues',
    rows: [
      {
        league: 'Elite 1',
        teams:
          'Stade Toulousain, Lille Métropole RC Villeneuvois, Montpellier RC, Blagnac Rugby Féminin, Stade Français Paris, Rennes EC, ASM Romagnat, Lons Rugby Féminin Béarn Pyrénées, Aviron Bayonnais, RC Chilly-Mazarin.',
        dates: 'September-May',
      },
      {
        league: 'Elite 2 (Pool A)',
        teams:
          'RC Toulon, Stade Bordelais, Atlantique Stade Rochelais, AC Bobigny 93, Nanterre Rugby Féminin, Rouen Université Club, Caen Rugby Club, Chartres Rugby Événement.',
        dates: 'September-May',
      },
      {
        league: 'Elite 2 (Pool B)',
        teams:
          'FC Grenoble Amazones, Nice Rugby Féminin, Lyon Rugby Féminin, Strasbourg Université Club, Dijon Bourgogne Féminin, USA Perpignan, RC Narbonne Féminin, AS Béziers Hérault Féminin.',
        dates: 'September-May',
      },
    ],
  },
  {
    id: 'belgium',
    label: 'Belgium Leagues',
    rows: [
      {
        league: 'Division 1',
        teams:
          'Dendermondse RC, Kituro RC, Boitsfort RC, Antwerp RC, Gent RC, Leuven RC, Frameries RC, BBRFC Celtic, Soignies',
        dates: 'September-April',
      },
      {
        league: 'Division 2',
        teams: 'ASUB, Namur, Curtrycke, Heusden-Zolder, Anderlecht, Liege, Waregem, Brigandze, Coq Mosan, Hamme',
        dates: 'September-April',
      },
    ],
  },
  {
    id: 'new-zealand',
    label: 'New Zealand Leagues',
    rows: [
      { league: 'Super Rugby Aupiki', teams: 'Blues, Chiefs Manawa, Hurricanes, Matatu', dates: 'March-April' },
      {
        league: 'Farah Palmer Cup (Premiership)',
        teams:
          'Canterbury Women, Waikato Women, Auckland Storm, Bay of Plenty Volcanix, Wellington Pride, Northland Kauri.',
        dates: 'July-October',
      },
      {
        league: 'Farah Palmer Cup (Championship)',
        teams:
          'Manawatu Cyclones, Taranaki Whio, Hawke’s Bay Tui, Otago Spirit, North Harbour Hibiscus, Tasman Mako, Southland Women.',
        dates: 'July-October',
      },
    ],
  },
]
