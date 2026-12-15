/** Display shapes of the links between players and brands. */

/** One player on the manager page of a brand. */
export type BrandLinkRow = {
  playerId: string
  name: string
  pictureFileId: string | null
  primaryPosition: string | null
  /** False while the player has not answered the request. */
  isAccepted: boolean
}

/** One brand on the page of a player. */
export type PlayerBrandLinkRow = {
  organisationId: string
  name: string
  slug: string
  type: 'CLUB' | 'UNION' | 'INSTITUTION' | 'BRAND'
  logoFileId: string | null
  /** False while the request waits for the player's answer. */
  isAccepted: boolean
}
