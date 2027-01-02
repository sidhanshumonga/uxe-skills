import { Component, inject } from '@angular/core'
import { injectMutation, QueryClient } from '@tanstack/angular-query-experimental'
import { TodosService, type Todo } from './todos.service'

@Component({ selector: 'app-todo-toggle', template: `<button (click)="toggle.mutate(todo)">Done</button>` })
export class TodoToggleComponent {
  todo!: Todo
  #client = inject(QueryClient)
  #todos = inject(TodosService)

  // Marks every cached todo list done before the server answers, and never puts it back.
  toggle = injectMutation(() => ({
    mutationFn: (todo: Todo) => this.#todos.toggle(todo.id),
    onMutate: async (todo: Todo) => {
      await this.#client.cancelQueries({ queryKey: ['todos'] })
      this.#client.setQueriesData<Todo[]>({ queryKey: ['todos'] }, (old) =>
        old?.map((t) => (t.id === todo.id ? { ...t, done: !t.done } : t)),
      )
    },
  }))
}
