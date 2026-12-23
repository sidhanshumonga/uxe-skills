<form method="POST" action="?/favorite">
	<input hidden type="checkbox" name="favorited" checked={article.favorited} />
	{#each tagList as tag}
		<input hidden name="tag" value={tag} />
	{/each}
	<button>Favorite article</button>
</form>
