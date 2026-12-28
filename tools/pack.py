"""Bake the selected meshes from the owner's Atomic Realm GLBs into the game.
Run from the project root using Python with numpy and Pillow. No extraction needed.
"""
from pathlib import Path
from zipfile import ZipFile
from struct import unpack_from
from io import BytesIO
from base64 import b64encode
import json
import numpy as np
from PIL import Image

selection = """
electric_pole_1 car wheel box_1 car_wreck_1 ac_unit jerry_can_with_nozzle
gas_station_annex_1 big_gas_sign_1 lamp_1 lamp_2 tanker_trailer_1 gas_pump_D_destroyed
propane_tank barrel_damaged_blue ShippingContainer1 ShippingContainer2 ShippingContainer3
OilTank1 OilBarrel1 ImprovisedHouse1 ImprovisedHouse2 LivingQuarters1
ImprovisedWindmill1 SteelBeamTower1 Fence1Long road_barrier road_chunk_1
soda_vending_machine freezer_1 pallet_cluster_1 wooden_spike_barricade
fridge_1 oven_1 generator_1 toolbox_1 car_seat_1 TV wall_machine fire_extinguisher_1
pickup_1 pickup_2 car_wheel tent tree_1_b tree_2_b tree_3_b
Bunker1 burning_barrel campfire pharmacy_building rubble_1 rubble_2
""".split()

def decode(data):
	size = unpack_from('<I', data, 12)[0]
	doc = json.loads(data[20:20+size])
	payload = memoryview(data)[28+size:]
	def buf(i):
		view=doc['bufferViews'][i]
		p=view.get('byteOffset',0)
		return payload[p:p+view['byteLength']]
	def accessor(i):
		a=doc['accessors'][i]
		dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
		n={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']]
		return np.frombuffer(buf(a['bufferView']),dtype=dtype,count=a['count']*n,offset=a.get('byteOffset',0)).reshape(-1,n)
	images={}
	def colors(p,f):
		mat=doc['materials'][p['material']]['pbrMetallicRoughness']
		if not 'baseColorTexture' in mat:
			return np.tile(np.array(mat.get('baseColorFactor',[1]*4)[:3])**.4545*255,(len(f),1))
		i=doc['textures'][mat['baseColorTexture']['index']]['source']
		if i not in images:
			images[i]=np.asarray(Image.open(BytesIO(buf(doc['images'][i]['bufferView']))).convert('RGB'))
		image=images[i]
		uv=accessor(p['attributes']['TEXCOORD_0'])[f].mean(axis=1)%1
		u,v=(uv*np.array([image.shape[1],image.shape[0]])).astype(int).T
		return image[v,u]
	def visit(i,parent):
		o=doc['nodes'][i]
		x,y,z,w=o.get('rotation',[0,0,0,1])
		r=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
					[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
					[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
		m=np.eye(4)
		m[:3,:3]=r*np.array(o.get('scale',[1,1,1]))
		m[:3,3]=o.get('translation',[0,0,0])
		if 'matrix' in o:m=np.array(o['matrix']).reshape(4,4).T
		m=parent@m
		if 'mesh' in o:
			for p in doc['meshes'][o['mesh']]['primitives']:
				v=accessor(p['attributes']['POSITION'])@m[:3,:3].T+m[:3,3]
				f=accessor(p['indices']).reshape(-1,3)
				if np.linalg.det(m[:3,:3])<0:f=f[:,::-1]
				yield o['name'],v[f],colors(p,f)
		for child in o.get('children',[]):yield from visit(child,m)
	for node in doc['scenes'][doc.get('scene',0)]['nodes']:yield from visit(node,np.eye(4))

def pack(name,parts):
	pts=np.concatenate([v for _,v,_ in parts])
	rgb=np.concatenate([c for _,_,c in parts])
	pts=pts.reshape(-1,3)
	low,high=pts.min(0),pts.max(0)
	size=high-low
	# Rebase at the bottom centre and quantize local positions for each model.
	raw=np.rint((pts-low)/np.maximum(size,1e-6)*65535).astype('<u2')
	verts,indices=np.unique(raw,axis=0,return_inverse=True)
	assert len(verts)<65536
	colors,lookup=np.unique(rgb.astype('u1'),axis=0,return_inverse=True)
	assert len(colors)<65536
	faces=np.column_stack([indices.reshape(-1,3),lookup.reshape(-1)]).astype('<u2')
	def b64(a):return b64encode(a.tobytes()).decode()
	print(name,size.round(2),len(faces),'tri',len(colors),'colors')
	return [size.round(5).tolist(),b64(verts),b64(faces),b64(colors)]

models={}
for path in sorted(Path('Assets').rglob('*.zip')):
	with ZipFile(path) as archive:
		for file in archive.namelist():
			name=Path(file).stem
			if not file.endswith('.glb') or name not in selection or name in models:continue
			parts=list(decode(archive.read(file)))
			if name=='pickup_1':
				models['engine']=pack('engine',[x for x in parts if x[0]=='engine'])
			if name=='pharmacy_building':
				parts=[p for p in parts if not p[0].startswith(('grass','wall_inside','floor_tiles','door_inside'))]
			models[name]=pack(name,parts)
missing=set(selection)-models.keys()
if missing:raise SystemExit('Missing models: '+str(missing))
Path('src/packed.json').write_text(json.dumps(models,separators=(',',':')),encoding='utf8')
