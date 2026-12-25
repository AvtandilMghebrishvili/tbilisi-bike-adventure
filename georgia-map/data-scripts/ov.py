import os,sys,concurrent.futures as cf
import pyarrow as pa, pyarrow.parquet as pq, pyarrow.compute as pc
from pyarrow import fs
R="overturemaps-us-west-2/release/2026-12-16.0"
W,S,E,N=39.9,41.0,46.8,43.65
s3=fs.S3FileSystem(anonymous=True,region="us-west-2",proxy_options=os.environ.get("HTTPS_PROXY"),tls_ca_file_path=os.environ.get("SSL_CERT_FILE") or "/root/.ccr/ca-bundle.crt")
def one(p):
    f=pq.ParquetFile(s3.open_input_file(p),pre_buffer=True); md=f.metadata
    nm=[md.schema.column(i).path for i in range(md.num_columns)]; ix={k:nm.index("bbox."+k) for k in("xmin","xmax","ymin","ymax")}
    gs=[]
    for g in range(md.num_row_groups):
        st={k:md.row_group(g).column(i).statistics for k,i in ix.items()}
        if st["xmin"].min<=E and st["xmax"].max>=W and st["ymin"].min<=N and st["ymax"].max>=S: gs.append(g)
    if not gs: return None
    out=[]
    for g in gs:
        t=f.read_row_group(g)
        if 'country' in t.column_names: t=t.filter(pc.equal(t['country'],'GE'))
        else:
            b=t['bbox'].combine_chunks(); t=t.filter(pc.and_(pc.and_(pc.less_equal(b.field('xmin'),E),pc.greater_equal(b.field('xmax'),W)),pc.and_(pc.less_equal(b.field('ymin'),N),pc.greater_equal(b.field('ymax'),S))))
        out.append(t)
    return pa.concat_tables(out)
def go(spec):
    th,ty=spec.split('/'); fl=[i.path for i in s3.get_file_info(fs.FileSelector(f"{R}/theme={th}/type={ty}"))]
    with cf.ThreadPoolExecutor(8) as ex: ps=[t for t in ex.map(one,fl) if t is not None and t.num_rows]
    t=pa.concat_tables(ps); pq.write_table(t,ty+'.parquet'); print(ty,t.num_rows,flush=True)
with cf.ThreadPoolExecutor(2) as ex: list(ex.map(go,sys.argv[1:]))
