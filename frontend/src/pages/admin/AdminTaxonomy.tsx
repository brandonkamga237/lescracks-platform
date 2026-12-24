import { PageParts } from '@/components/admin/AdminTable';
import NameList from '@/components/admin/NameList';
import { adminApi } from '@/services/adminApi';
import { api } from '@/services/api';

/** The words contents are filed under: the few themes, and the tags. */
export default function AdminTaxonomy() {
  return (
    <div>
      <h1 className="mb-5 font-display text-2xl font-bold tracking-tight text-t1">Thèmes et tags</h1>
      <PageParts>
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-8">
          <NameList title="Thèmes" description="Un seul par contenu. Les membres les choisissent aussi comme centres d’intérêt." one="un thème" placeholder="Ex. Développement web" maxLength={80}
            deletion={() => 'Un thème encore utilisé par un contenu ne peut pas être supprimé.'}
            load={api.categories} create={adminApi.createCategory} rename={adminApi.renameCategory} remove={adminApi.deleteCategory} />
          <NameList title="Tags" description="Autant que tu veux par contenu." one="un tag" placeholder="Ex. React" maxLength={60}
            deletion={() => 'Il sera retiré de tous les contenus qui le portent.'}
            load={api.tags} create={adminApi.createTag} rename={adminApi.renameTag} remove={adminApi.deleteTag} />
        </div>
      </PageParts>
    </div>
  );
}
