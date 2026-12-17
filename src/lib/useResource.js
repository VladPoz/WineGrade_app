import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Loads data with `load` whenever `deps` change; `reload` fetches again without flashing the loader.
 */
export function useResource(load, deps) {
  const [state, setState] = useState({ data: null, response: null, error: null, loading: true })
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })
  const requestId = useRef(0)

  const run = useCallback((silent) => {
    const id = ++requestId.current
    if (!silent) setState((current) => ({ ...current, loading: true, error: null }))
    return loadRef
      .current()
      .then((response) => {
        if (id === requestId.current) setState({ data: response?.data ?? null, response, error: null, loading: false })
        return response
      })
      .catch((error) => {
        if (id === requestId.current) setState((current) => ({ ...current, error, loading: false }))
      })
  }, [])

  useEffect(() => {
    run(false)
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  const reload = useCallback(() => run(true), [run])
  const setData = useCallback((update) => setState((current) => ({ ...current, data: update(current.data) })), [])

  return { ...state, reload, setData }
}
