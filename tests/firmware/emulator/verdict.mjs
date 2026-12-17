// Only the known probe protocol can produce a passing application result.
export function bootResult(chip,log,restart=false){
  if(restart||/rst:.*\brst:/s.test(log))return 'reset'
  const start='PINLAB_SETUP chip=ESP32-'+chip.toUpperCase()
  if(!log.includes(start))return 'no-app'
  const after=log.slice(log.indexOf(start))
  if(!/PINLAB_TICK 1\r?\n[\s\S]*PINLAB_TICK 2\r?\n[\s\S]*PINLAB_TICK 3(?:\r?\n|$)/.test(after))return 'incomplete'
  return 'pass'
}
