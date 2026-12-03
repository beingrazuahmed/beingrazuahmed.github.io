#!/usr/bin/env python3
"""Pinned child executable for two fixed synthetic count summaries, not a sandbox for arbitrary code."""
import json
import math
import resource
import sys

VALUES={"counts-a":(2,4,9),"counts-b":(-2,0,2,2)}
MAX_FRAME=512

def check_pairs(pairs):
    out={}
    for key,value in pairs:
        if key in out:
            raise ValueError("Duplicate key")
        out[key]=value
    return out

def reject_constant(_):
    raise ValueError("Invalid JSON constant")

def restricted(event,_):
    if event=="open" or event.startswith(("socket.","subprocess.","ctypes.","os.exec","os.spawn","os.fork",
                                         "os.posix_spawn","os.system","os.chdir","os.remove","os.rename","os.mkdir")):
        raise PermissionError("Blocked in isolated calculation")

def main():
    resource.setrlimit(resource.RLIMIT_CPU,(1,1))
    resource.setrlimit(resource.RLIMIT_AS,(128*1024*1024,128*1024*1024))
    resource.setrlimit(resource.RLIMIT_FSIZE,(0,0))
    resource.setrlimit(resource.RLIMIT_NOFILE,(24,24))
    sys.addaudithook(restricted)
    # Check the audit gate without issuing socket, file or subprocess operations.
    for event in ("open","socket.__new__","subprocess.Popen","os.system"):
        try:
            sys.audit(event)
        except PermissionError:
            continue
        raise RuntimeError("Isolation self-check failed")
    raw=sys.stdin.buffer.read(MAX_FRAME+1)
    if not 0<len(raw)<=MAX_FRAME:
        raise ValueError("Worker frame size")
    request=json.loads(raw.decode("utf-8"),object_pairs_hook=check_pairs,parse_constant=reject_constant)
    if (type(request) is not dict or set(request)!={"version","caseId"} or
            type(request["version"]) is not int or request["version"]!=1 or
            type(request["caseId"]) is not str or request["caseId"] not in VALUES):
        raise ValueError("Unsupported worker frame")
    values=VALUES[request["caseId"]]
    n,total=len(values),sum(values)
    common=math.gcd(total,n)
    summary={"n":n,"sum":total,"min":min(values),"max":max(values),
             "mean":{"numerator":total//common,"denominator":n//common}}
    answer={"version":1,"caseId":request["caseId"],"summary":summary}
    sys.stdout.write(json.dumps(answer,sort_keys=True,separators=(",",":"),allow_nan=False)+"\n")

if __name__=="__main__":
    try:
        main()
    except (ValueError,RuntimeError,OSError,RecursionError):
        sys.exit(2)
