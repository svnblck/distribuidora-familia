import {spawnSync} from 'node:child_process';
for(const name of ['ze-accounts','ze-payments','ze-lab','sale-discount','general-report','api-client']){const r=spawnSync(process.execPath,['tests/'+name+'.cjs'],{stdio:'inherit'});if(r.status)process.exit(r.status)}
