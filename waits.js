// 텐파이일 때 화료할 수 있는 패 표시 (원본 KillerDucky에는 없는 추가 기능)
// 패 번호: 11-19 만, 21-29 통, 31-39 삭, 41-47 자패, 51-53 적5
const KINDS = [1, 2, 3].flatMap(s => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => s * 10 + n)).concat([41, 42, 43, 44, 45, 46, 47])
const norm = t => t > 50 ? (t - 50) * 10 + 5 : t

function allSets(c) {
    const t = KINDS.find(k => c[k] > 0)
    if (t === undefined) return true
    if (c[t] >= 3) {
        c[t] -= 3
        const ok = allSets(c)
        c[t] += 3
        if (ok) return true
    }
    if (t < 40 && c[t + 1] > 0 && c[t + 2] > 0) {
        c[t]--; c[t + 1]--; c[t + 2]--
        const ok = allSets(c)
        c[t]++; c[t + 1]++; c[t + 2]++
        if (ok) return true
    }
    return false
}

function isAgari(c, size) {
    if (size == 14) {
        if (KINDS.filter(k => c[k] == 2).length == 7) return true // 치또이츠
        const yao = KINDS.filter(k => k > 40 || k % 10 == 1 || k % 10 == 9)
        if (yao.every(k => c[k] > 0) && yao.reduce((a, k) => a + c[k], 0) == 14) return true // 국사무쌍
    }
    for (const k of KINDS) {
        if (c[k] >= 2) {
            c[k] -= 2
            const ok = allSets(c)
            c[k] += 2
            if (ok) return true
        }
    }
    return false
}

const count = tiles => {
    const c = Object.fromEntries(KINDS.map(k => [k, 0]))
    for (const t of tiles) c[norm(t)]++
    return c
}

// 버릴 차례가 아닌 손패(13, 10, 7, 4, 1장)의 화료패
export function winningTiles(tiles) {
    const c = count(tiles)
    return KINDS.filter(k => {
        if (c[k] >= 4) return false
        c[k]++
        const ok = isAgari(c, tiles.length + 1)
        c[k]--
        return ok
    })
}

// 화면에 보이는 패 (내 손패, 버림패, 울음, 도라표시패)
function seenCount(gs, hand) {
    const seen = [...hand, ...gs.doraIndicator.slice(0, gs.thisRoundExtraDoras + 1)]
    for (const pond of gs.discardPond) seen.push(...pond.filter(t => !t.called).map(t => t.tile))
    for (const calls of gs.calls) {
        calls.forEach((x, i) => {
            if (typeof x == 'number') seen.push(x)
            if (x == 'float' && calls[i + 1] == 'back') seen.push(calls[i - 2], calls[i - 2]) // 암깡의 엎어둔 2장
        })
    }
    return count(seen)
}

const img = t => `<img src="media/Regular_shortnames/${norm(t) % 10}${'mpsz'[Math.floor(norm(t) / 10) - 1]}.svg" style="width:calc(var(--zoom)*26px);vertical-align:middle;background:#eee;border-radius:3px;padding:1px">`

export function showWaits(GS) {
    let box = document.querySelector('.wait-info')
    if (!box) {
        box = document.createElement('div')
        box.className = 'wait-info'
        box.style.cssText = 'background:var(--color-accent3);padding:10px;width:calc(var(--zoom)*260px);margin:10px auto 0'
        document.querySelector('.killer-call-bars').after(box)
    }
    const gs = GS.gs, me = GS.heroPidx
    const hand = [...gs.hands[me]]
    if (gs.drawnTile[me]) hand.push(gs.drawnTile[me])
    const seen = seenCount(gs, hand)
    const river = new Set(gs.discardPond[me].map(t => norm(t.tile)))

    // waits 한 줄. discard 가 있으면 그 패를 버린 뒤의 대기
    const line = (rest, discard) => {
        const waits = winningTiles(rest)
        if (!waits.length) return null
        const left = waits.map(w => 4 - seen[w])
        const furiten = waits.some(w => river.has(w) || (discard && norm(discard) == w))
        return waits.map((w, i) => `${img(w)}<small>×${left[i]}</small>`).join(' ') +
            ` <small>계 ${left.reduce((a, b) => a + b, 0)}장${furiten ? ' · <b style="color:#f88">후리텐</b>' : ''}</small>`
    }

    const rows = []
    if (hand.length % 3 == 1) {
        const l = line(hand)
        if (l) rows.push(l)
    } else if (!gs.handOver) {
        const ev = GS.ge[GS.hand_counter][GS.ply_counter].mortalEval
        const pick = i => ev && GS.showMortal && ev.details[i].action.type == 'dahai' ? norm(ev.details[i].action.pai) : null
        const best = pick(0), mine = ev ? pick(ev.actual_index) : null
        const done = new Set()
        hand.forEach((d, i) => {
            if (done.has(norm(d))) return
            done.add(norm(d))
            const l = line(hand.filter((_, j) => j != i), d)
            if (!l) return
            const who = [mine == norm(d) ? '나' : '', best == norm(d) ? '모탈' : ''].filter(Boolean).join('·')
            rows.push(`타 ${img(d)} → ${l}${who ? ` <small>(${who})</small>` : ''}`)
        })
    }
    box.style.display = rows.length ? '' : 'none'
    box.innerHTML = '<b>텐파이 대기</b>' + rows.map(r => `<div style="margin-top:6px">${r}</div>`).join('')
}
