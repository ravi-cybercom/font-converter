"""Line up probe output with the codes that produced it.

The reference page collapses repeated spaces, so a code that converts to nothing
leaves no trace and shifts every later token. align(codes, tokens, known) tries
every placement of the empty codes that keeps the codes already known (from the
Unicode samples) in the right place, and returns the possible value of each code.
"""
import json,sys
from functools import lru_cache
def align(codes,toks,cons):
    n,m=len(codes),len(toks)
    sys.setrecursionlimit(10000)
    @lru_cache(None)
    def f(i,j):
        # returns number of solutions (capped) from state
        if i==n: return 1 if j==m else 0
        c=codes[i]; tot=0
        # empty
        if c not in cons or cons[c]=='': tot+=f(i+1,j)
        if j<m and (c not in cons or cons[c]==toks[j]): tot+=f(i+1,j+1)
        return min(tot,10**6)
    print('solutions',f(0,0))
    # enumerate unique assignments per code
    poss={c:set() for c in codes}
    def walk(i,j,acc):
        pass
    # compute per-code possible values via forward/backward
    from collections import defaultdict
    @lru_cache(None)
    def reach(i,j):
        if i==0: return j==0
        c=codes[i-1]; r=False
        if (c not in cons or cons[c]=='') and reach(i-1,j): r=True
        if j>0 and (c not in cons or cons[c]==toks[j-1]) and reach(i-1,j-1): r=True
        return r
    for i,c in enumerate(codes):
        for j in range(m+1):
            if not reach(i,j): continue
            if (c not in cons or cons[c]=='') and f(i+1,j): poss[c].add('')
            if j<m and (c not in cons or cons[c]==toks[j]) and f(i+1,j+1): poss[c].add(toks[j])
    return poss
