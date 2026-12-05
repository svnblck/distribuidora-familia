'use client';
import {useState} from 'react';
import {Search,ExternalLink,Plus,Package} from 'lucide-react';
import {zeCategories} from '../lib/categories';
import type {Product} from './dashboard';
const ze='https://rezenha.ze.delivery/o-que-vende-no-ze-delivery-descubra-e-faca-o-seu-pedido/';
const masters='https://distribuidora-masters.menui.com.br/';
const solucao='https://www.solucaoatacado.com.br/';
const kibon='https://www.kibon.com.br/nossas-marcas/sorvetes.html';
const ideas=[
 {category:'Cerveja Gelada',names:['Heineken 473ml','Stella Gold 473ml'],source:'Masters · Belo Horizonte',url:masters,price:'R$ 6,49 / R$ 6,80',note:'Preços anunciados por unidade. Confira a embalagem e o estoque.'},
 {category:'Chocolates',names:['Barras de chocolate','Bombons'],source:'Categoria no Zé · catálogo por endereço',url:'https://www.ze.delivery/',note:'Tipos sugeridos para cotação. Marca, embalagem e preço ainda a confirmar.'},
 {category:'Chopp',names:['Barril de chopp'],source:'Solução Atacado · BH e região',url:solucao,note:'Cotação por capacidade do barril. Avalie a estrutura para servir.'},
 {category:'Churrasco',names:['Carvão','Fósforos'],source:'Zé · portfólio geral',url:ze,note:'Compare peso e embalagem; são itens para completar o pedido.'},
 {category:'Conveniência',names:['Copos descartáveis','Guardanapos','Palitos'],source:'Zé · portfólio geral',url:ze,note:'Confira quantidade por pacote e custo de compra.'},
 {category:'Destilados',names:['Vodca Smirnoff','Gin Tanqueray','Whisky White Horse'],source:'Zé · portfólio geral',url:ze,note:'Compare a mesma versão e volume da garrafa.'},
 {category:'Drinks Prontos',names:['Smirnoff Ice','Xeque Mate'],source:'Zé · portfólio geral',url:ze,note:'Confira sabores, volume e giro antes de ampliar.'},
 {category:'Mercadinho',names:['Biscoitos','Azeitonas'],source:'Zé · portfólio geral',url:ze,note:'Produtos de acompanhamento; priorize validade e giro.'},
 {category:'Refri e Energ',names:['Guaraná 2L','Monster tradicional 473ml'],source:'Masters · Belo Horizonte',url:masters,price:'R$ 9,00 / R$ 11,00',note:'Preços de oferta anunciados. Não são custo de atacado.'},
 {category:'Salgadinhos',names:['Ruffles 32g','Gulozitos cebola'],source:'Masters · Belo Horizonte',url:masters,price:'R$ 4,50 / R$ 4,80',note:'Gulozitos sem peso confirmado no anúncio; confirme antes de comparar.'},
 {category:'Sobremesas',names:['Doces em potes','Mini doces'],source:'Cidol · Belo Horizonte',url:'https://www.cidol.com.br/',note:'Linhas do fornecedor local; sabores, tamanhos e preços sob consulta.'},
 {category:'Sorvetes',names:['Tablito','Chicabon','Eskibon'],source:'Kibon · catálogo nacional',url:kibon,note:'Sem cotação local confirmada. Avalie freezer, fornecedor e validade.'},
 {category:'Sucos e Chás',names:['Néctares','Chás prontos'],source:'Solução Atacado · BH e região',url:solucao,note:'Linhas do fornecedor; confirme marca, volume e cotação.'},
 {category:'Vinhos',names:['Reno Cabernet Sauvignon','Alecrim rosé','Concha y Toro Pedro Gimenez'],source:'Zé · portfólio geral',url:ze,note:'Confira rótulo, safra e volume para comparar preços.'},
 {category:'Zero e Fit',names:['Refrigerantes zero','Cervejas sem álcool'],source:'Categoria no Zé · catálogo por endereço',url:'https://www.ze.delivery/',note:'Tipos sugeridos para cotação; disponibilidade local a confirmar.'},
 {category:'Águas e Gelo',names:['Água com gás','Água sem gás','Gelo em cubos'],source:'Solução Atacado · BH e região',url:solucao,note:'Compare volume, peso e espaço para armazenamento.'},
];
const aliases:Record<string,string[]>={'Cerveja Gelada':['Cervejas'],'Drinks Prontos':['Bebidas prontas'],'Refri e Energ':['Não alcoólicos','Energéticos'],'Salgadinhos':['Petiscos'],'Churrasco':['Gelo / Carvão'],'Águas e Gelo':['Gelo / Carvão']};
const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export default function CategoryResearch({products,onAdd}:{products:Product[];onAdd:(p:Product)=>void}){
 const [category,setCategory]=useState('all'),[query,setQuery]=useState('');
 const filtered=ideas.filter(o=>(category==='all'||category===o.category)&&norm(o.category+' '+o.names.join(' ')).includes(norm(query)));
 return <section className="market-opportunities category-research"><div className="section-heading"><div><span className="eyebrow">AS 16 CATEGORIAS DO ZÉ</span><h2>Sugestões por categoria</h2></div><Package size={23}/></div><p>Pesquisa consultada em 10/10/2026. Catálogos locais e nacionais identificados em cada cartão. Ideias para avaliar: não comprovam que o produto está no seu estoque.</p><div className="filters"><div className="search"><Search size={18}/><input value={query} aria-label="Buscar sugestões por categoria" placeholder="Buscar categoria ou sugestão..." onChange={e=>setQuery(e.target.value)}/></div><select aria-label="Categoria das sugestões" value={category} onChange={e=>setCategory(e.target.value)}><option value="all">Todas as categorias</option>{zeCategories.map(c=><option key={c}>{c}</option>)}</select></div><div className="opportunity-grid">{filtered.map(o=>{const count=products.filter(p=>!p.pendingPrice&&[o.category,...(aliases[o.category]||[])].includes(p.category)).length;return <article key={o.category}><span className="category-research-tag">{o.category}</span><h3>{o.names.join(' · ')}</h3>{o.price?<strong>{o.price}</strong>:<span className="quote-needed">Preço a consultar</span>}<a className="research-card-source" href={o.url} target="_blank" rel="noopener noreferrer">{o.source}<ExternalLink size={12}/></a><p>{o.note}</p><small>{count} cadastro(s) oficial(is) nesta categoria ou categoria relacionada.</small><div className="research-add-list">{o.names.map(name=>{const existing=products.find(p=>norm(p.name)===norm(name));return <button key={name} className="text-btn" disabled={!!existing} onClick={()=>onAdd({name,category:o.category,price:0,active:false,review:true,pendingPrice:true,notes:'Sugestão de pesquisa; confirmar estoque, embalagem e preço.',revision:1})}><Plus size={12}/>{existing?'Já cadastrado: ':'Conferir cadastro: '}{name}</button>})}</div></article>})}</div>{!filtered.length&&<div className="empty">Nenhuma sugestão neste filtro.</div>}<p className="category-research-footer">Sem reajustes automáticos. Preços não publicados ficam como “a consultar”. A cobertura local não é uma média de BH ou Venda Nova; os catálogos nacionais precisam de validação para o seu endereço.</p></section>
}
