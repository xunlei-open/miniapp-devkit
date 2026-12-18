/** 会员资格始终从已登录账号读取，会员详情单独判空。 */
export async function checkAccountProfile() {
  const profile = await xunlei.account.getProfile()
  if (!profile) return
  const isVip: boolean = profile.isVip
  if (profile.vipInfo) {
    // @ts-expect-error 会员资格只在账号资料顶层返回。
    void profile.vipInfo.isVip
  }
  return isVip
}
