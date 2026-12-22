import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeLogic } from './merge.mjs'

const { puzzle, route, mergeStars, rollout, action, advance } = mergeLogic
const silent = () => {}

test('Every conflict starts unsolved and has a legal solution at par', () => {
  for (let seed = 0; seed < 150; seed++) {
    for (const level of [1, 2, 3]) {
      for (let wave = 0; wave < 8; wave++) {
        const p = puzzle(seed, wave, level)
        const { cost, path } = route(p)
        const unique = new Set(p.picks).size
        assert.ok(unique < 4)
        if (wave === 3) assert.equal(unique, 2)
        if (wave === 4) assert.ok(p.picks.some(x => p.picks.filter(y => y === x).length === 3))
        assert.equal(cost, p.par)
        assert.equal(new Set(path).size, 4)
        for (const [i, choices] of p.allowed.entries()) {
          assert.ok(choices.includes(path[i]))
          assert.ok(choices.includes(p.picks[i]))
        }
      }
    }
  }
})

test('Merges reward completion and efficiency', () => {
  assert.equal(mergeStars(3, 0), 0)
  assert.equal(mergeStars(4, 0), 1)
  assert.equal(mergeStars(6, 0), 2)
  assert.equal(mergeStars(8, 4), 3)
  assert.equal(mergeStars(8, 5), 2)
})

test('Deterministic rollout can be shipped by reacting quickly in parallel', () => {
  for (let seed = 0; seed < 60; seed++) {
    for (const level of [1, 2, 3]) {
      const g = rollout(seed, level, false)
      assert.deepEqual(g, rollout(seed, level, false))
      let stars
      for (let tick = 0; tick < 450 && stars === undefined; tick++) {
        for (const site of g.sites) {
          if (site.state === 'ready') assert.equal(action(g, site, true), 'tap')
          if (site.state === 'alarm' && site.elapsed >= .4) assert.equal(action(g, site, false), 'good')
        }
        stars = advance(g, .1, silent)
      }
      assert.equal(stars, 3)
      assert.equal(g.recoveries, 2 + level * 2)
      assert.equal(g.trust, 100)
      assert.ok(g.sites.every(s => s.stage === 5 && s.faults.length === 0))
    }
  }
})

test('Reject risky commands, ignore duplicate pushes, stop on an unhandled outage', () => {
  const g = rollout(82, 1, false)
  const [s] = g.sites
  s.faults = [1]
  assert.equal(action(g,s,false), undefined)
  assert.equal(action(g,s,true), 'tap')
  assert.equal(action(g,s,true), undefined)
  advance(g,3,silent)
  assert.equal(s.state, 'alarm')
  assert.equal(action(g,s,true), 'bad')
  assert.equal(g.trust, 90)
  assert.equal(advance(g,30,silent), 0)
  assert.equal(g.trust, 0)
  assert.equal(action(g,s,false), undefined)
})

test('Trust uses a grace period and depletes slower in relaxed mode', () => {
  for (const relaxed of [false, true]) {
    const g = rollout(100, 2, relaxed)
    Object.assign(g.sites[0], {stage:5, state:'alarm'})
    advance(g,.8,silent)
    assert.equal(g.trust,100)
    advance(g,2,silent)
    if (relaxed) assert.ok(g.trust > 90)
    else assert.ok(g.trust < 85)
    g.sites.forEach(s => { s.state = 'live' })
    for (const [trust,stars] of [[1,1],[54,1],[55,2],[84,2],[85,3]]) {
      g.trust = trust
      assert.equal(advance(g,.1,silent), stars)
    }
  }
})
