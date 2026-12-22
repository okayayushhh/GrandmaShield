'use strict'
const { summary, rules } = require('../ui/rules')

function describe(report, platform) {
  const s = summary(report.checks)
  return {
    source: platform === 'lab' ? 'lab' : 'live',
    platform,
    device: report.device,
    time: report.time,
    score: s.score,
    passed: s.pass.length,
    needsAttention: s.issues.length,
    unverified: s.unknown.length,
    checks: report.checks.map((c) => {
      const rule = rules[c.id]
      return {
        id: c.id, title: rule.title, weight: rule.weight, state: c.state,
        evidence: c.evidence,
        recommendation: c.state === 'pass' ? null : rule.steps,
        fix: platform !== 'darwin' && c.state === 'issue' && c.fix === true,
      }
    }),
  }
}

function textReport(r) {
  const labels = { pass: 'Passed', issue: 'Review', unknown: 'Unverified' }
  const result = [
    'GrandmaShield  |  ' + r.device + '  |  ' + new Date(r.time).toISOString(),
    'Read-only scan of this computer. No settings were changed.',
    r.score === null ? 'Score unavailable' : 'Security score: ' + r.score + '/100',
    r.passed + ' passed, ' + r.needsAttention + ' to review, ' + r.unverified + ' unverified',
    'The score excludes unverified settings and does not guarantee safety.',
  ]
  for (const state of ['issue', 'unknown', 'pass']) {
    for (const c of r.checks.filter((c) => c.state === state)) {
      result.push('', '[' + labels[state] + '] ' + c.title, '  ' + c.evidence)
      if (c.recommendation) result.push('  ' + c.recommendation)
    }
  }
  return result.join('\n')
}

module.exports = { describe, textReport }
