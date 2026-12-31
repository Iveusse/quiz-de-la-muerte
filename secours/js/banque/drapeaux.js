// Drapeaux à reconnaître. Images : vendor/drapeaux (flag-icons, licence MIT). « niveau[j/k]|groupe|code=pays »
// Pas de drapeaux presque identiques dans la liste : Tchad et Roumanie, Monaco et Indonésie, Luxembourg et Pays-Bas...
const T = `
1j|a|fr=La France; it=L'Italie; de=L'Allemagne; be=La Belgique; es=L'Espagne; ie=L'Irlande
1j|b|jp=Le Japon; cn=La Chine; ca=Le Canada; ch=La Suisse; us=Les États-Unis; gb=Le Royaume-Uni; br=Le Brésil; tr=La Turquie
2j|a|pt=Le Portugal; nl=Les Pays-Bas; ro=La Roumanie; mx=Le Mexique; ci=La Côte d'Ivoire; hu=La Hongrie; sn=Le Sénégal; cm=Le Cameroun
2j|c|se=La Suède; no=La Norvège; dk=Le Danemark; fi=La Finlande; is=L'Islande; gr=La Grèce
2j|b|ma=Le Maroc; tn=La Tunisie; dz=L'Algérie; vn=Le Viêt Nam; kr=La Corée du Sud; in=L'Inde; za=L'Afrique du Sud; ar=L'Argentine; il=Israël; cu=Cuba
2j|d|au=L'Australie; pl=La Pologne; ua=L'Ukraine; ru=La Russie; at=L'Autriche; cz=La Tchéquie; id=L'Indonésie; th=La Thaïlande; cl=Le Chili
3k|a|ml=Le Mali; gn=La Guinée; ng=Le Nigeria; pe=Le Pérou; am=L'Arménie; co=La Colombie; bg=La Bulgarie; bj=Le Bénin; ga=Le Gabon; sl=La Sierra Leone; cg=Le Congo; tz=La Tanzanie; ye=Le Yémen; mu=L'île Maurice
3k|d|ee=L'Estonie; lv=La Lettonie; lt=La Lituanie; sk=La Slovaquie; si=La Slovénie; nz=La Nouvelle-Zélande; cr=Le Costa Rica; ph=Les Philippines; ve=Le Venezuela; pa=Le Panama; uy=L'Uruguay; tl=Le Timor oriental
3k|b|pk=Le Pakistan; bd=Le Bangladesh; np=Le Népal; ge=La Géorgie; mk=La Macédoine du Nord; al=L'Albanie; ba=La Bosnie-Herzégovine; jm=La Jamaïque; so=La Somalie; gh=Le Ghana; et=L'Éthiopie; ke=Le Kenya; na=La Namibie; bw=Le Botswana; mg=Madagascar; rw=Le Rwanda; cy=Chypre; kz=Le Kazakhstan; kh=Le Cambodge; la=Le Laos; mn=La Mongolie; my=La Malaisie; sg=Singapour; lb=Le Liban; jo=La Jordanie; iq=L'Irak; qa=Le Qatar; bh=Bahreïn; kw=Le Koweït; ae=Les Émirats arabes unis; kp=La Corée du Nord; tt=Trinité-et-Tobago; bs=Les Bahamas; bb=La Barbade; gy=Le Guyana; ao=L'Angola; mz=Le Mozambique; zm=La Zambie; ug=L'Ouganda; cd=La République démocratique du Congo; sc=Les Seychelles; ly=La Libye; bf=Le Burkina Faso; tg=Le Togo; lr=Le Liberia; az=L'Azerbaïdjan; pg=La Papouasie-Nouvelle-Guinée`;
export const FLAGS = ['Drapeaux', 'drapeaux', 'Quel pays a ce drapeau ?', T];
